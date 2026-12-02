import { AxiosError } from 'axios';
import { apiClient } from './api';
import { sessionsService } from './sessions.service';
import {
  Project,
  ProjectStatus,
  ProjectFilterParams,
  CreateProjectPayload,
  ProjectCounselor,
  CounselorSession,
  ProjectSlot,
  ProjectStudentDetail,
  StudentSessionDetail,
  ProjectStudent,
  TimeSlot,
  StudentDuplicateCheckResult,
} from '@/types/project.types';
import { PaginatedResponse } from '@/types/api.types';
import {
  formatFullName,
  getApiErrorMessage,
  getApiErrorStatus,
  normalizePhone,
  parseApiDate,
} from '@/utils';
import { hasJoinWindowClosed } from './sessions.service';

// ---- Backend project shape (GET /projects) — Institute was merged into Project, so
// address/contactNumber/primaryEmail/languageId now live directly on the project row. ----
interface ApiProject {
  id: string;
  code?: string;
  name: string;
  address?: string;
  contactNumber?: string;
  primaryEmail?: string;
  languageId?: string;
  fromDate: string;
  toDate: string;
  status: 'ACTIVE' | 'CLOSED' | 'DELETED';
  _count?: { students: number; counsellors: number; counsellorSlots: number };
  createdAt?: string;
  // true if any of this project's students is currently 🚩 flagged (idle too long / missed
  // session) — only present on the list endpoint, see GET /projects in api-list.md.
  hasFlaggedStudent?: boolean;
}

// POST /students/check-duplicates response shape.
interface ApiDuplicateCheckResult {
  index: number;
  isDuplicate: boolean;
  matches: { field: string; value: string; studentId: string; projectId: string; projectName: string }[];
}

// Directory shape (GET /counsellors) — used to match project uploads by code.
interface ApiCounsellorDir {
  id: string;
  counsellorCode: string;
  mobile: string;
  meetingLink?: string | null;
  user?: { firstName: string; lastName: string; email: string };
}

// GET /students?projectId — className/divisionName are plain free-text fields on the
// Student row now (no Division/Class entity to join against).
// Workflow stages in which an admin may detach a student from their counsellor: the session
// phase, before Session 2 is done (see POST /sessions/students/{id}/detach).
const DETACHABLE_WORKFLOW_STATUSES = ['SESSION_SCHEDULED', 'SESSION_1_COMPLETED', 'COUNSELLOR_FEEDBACK_REPORT'];

interface ApiStudent {
  id: string;
  studentCode: string;
  mobile: string;
  whatsappNumber?: string;
  parentMobile: string;
  parentEmail?: string;
  fatherName?: string;
  workflowStatus: string;
  isDiscontinued?: boolean;
  user: { firstName: string; lastName: string; email: string };
  project?: { id: string };
  className?: string;
  divisionName?: string;
  // Computed live by the backend (never stored): derived stage + ageing/🚩 flag.
  stageInfo?: {
    stage: string;
    stageLabel: string;
    stageEnteredAt: string;
    ageDays: number;
    flagged: boolean;
    flagReason: 'IDLE' | 'MISSED_SESSION' | null;
  };
}

// GET /sessions?projectId  and  GET /sessions/slots?projectId
interface ApiSession {
  id: string;
  studentId: string;
  sessionNumber: 'SESSION_1' | 'SESSION_2';
  scheduledDate: string;
  startTime: string;
  endTime: string;
  status: 'SCHEDULED' | 'COMPLETED' | 'CANCELLED';
  meetingLink?: string | null;
  notes?: string | null;
  // Set by POST /sessions/{id}/join (§10.7) when each party actually joins — the ✓ the
  // schedule table shows means both of these are non-null, not just that time has passed.
  studentJoinedAt?: string | null;
  counsellorJoinedAt?: string | null;
  // Reconciled lazily by the backend once a scheduled session's end time passes with
  // no join recorded — this is the 🚩 "missed session" the schedule table shows.
  studentNoShow?: boolean;
  counsellorNoShow?: boolean;
  counsellor?: { id: string; counsellorCode: string; user: { firstName: string; lastName: string; email: string } };
  student?: {
    id: string;
    studentCode: string;
    mobile: string;
    user: { firstName: string; lastName: string; email: string };
    className?: string;
    divisionName?: string;
  };
}
interface ApiSlot {
  id: string;
  slotDate: string;
  startTime: string;
  endTime: string;
  status: 'OPEN' | 'BOOKED';
  sessionId?: string | null;
  counsellor?: { id: string; counsellorCode: string; user: { firstName: string; lastName: string } };
}

const SESSION_STATUS: Record<string, 'completed' | 'scheduled' | 'pending'> = {
  COMPLETED: 'completed',
  SCHEDULED: 'scheduled',
  CANCELLED: 'pending',
};

// workflowStatus → a readable "stage" label for the students table.
const WORKFLOW_STAGE: Record<string, string> = {
  DRAFT: 'Login Activated',
  PROFILE_COMPLETED: 'Profile Completed',
  PRE_COUNSELLING_FORMS_SUBMITTED: 'Pre-Counselling Done',
  ASSESSMENT_PENDING: 'Assessment Pending',
  ASSESSMENT_COMPLETED: 'Assessment Done',
  SESSION_SCHEDULED: 'Session Scheduled',
  SESSION_1_COMPLETED: 'Session 1 Done',
  SESSION_2_COMPLETED: 'Session 2 Done',
  COMPLETED: 'Completed',
};

const API_TO_STATUS: Record<string, ProjectStatus> = {
  ACTIVE: 'active',
  CLOSED: 'closed',
  DELETED: 'deleted',
};
const STATUS_TO_API: Record<string, string> = {
  active: 'ACTIVE',
  closed: 'CLOSED',
  deleted: 'DELETED',
};

const SLOT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// "2026-02-18" -> "18 Feb 2026", the format the schedule table renders.
const formatSlotDate = (ymd: string): string => {
  const [y, m, d] = ymd.split('-');
  if (!y || !m || !d) return ymd;
  return `${d} ${SLOT_MONTHS[Number(m) - 1] ?? m} ${y}`;
};

// "9" + "B" -> "9 - B"; skips the " - " when division is missing or repeats the class.
const formatGrade = (className?: string, divisionName?: string): string =>
  className && divisionName && divisionName !== className
    ? `${className} - ${divisionName}`
    : className || divisionName || '';

const sameName = (a: string | undefined, b: string | undefined): boolean =>
  (a ?? '').trim().toLowerCase() === (b ?? '').trim().toLowerCase();

// PATCH /students/{id} can't change a login email; the caller is told when one was typed
// so it can say so instead of reporting a clean save.
export interface SaveStudentResult {
  emailChangeIgnored: boolean;
}

const mapProject = (p: ApiProject): Project => ({
  id: p.id,
  code: p.code,
  name: p.name,
  instituteName: p.name,
  location: p.address || undefined,
  email: p.primaryEmail || undefined,
  phone: p.contactNumber || undefined,
  counselorCount: p._count?.counsellors ?? 0,
  studentCount: p._count?.students ?? 0,
  status: API_TO_STATUS[p.status] ?? 'active',
  validFrom: parseApiDate(p.fromDate),
  validTo: parseApiDate(p.toDate),
  createdAt: (p.createdAt ?? '').slice(0, 10),
  hasRedFlag: p.hasFlaggedStudent ?? false,
});

// POST /projects/wizard is one transaction, but only the project's own fields
// (code/name/contactNumber/primaryEmail) are all-or-nothing (409 on conflict, nothing
// created). A conflicting student row or counsellor slot is skipped rather than failing
// the whole call, so the response reports what landed vs. what was skipped and why.
export interface StudentSkipReason {
  index: number;
  reason: string;
}
export interface SlotSkipReason {
  counsellorCode: string;
  date: string;
  startTime: string;
  reason: string;
}
export interface CreateProjectResult {
  project: Project;
  studentsCreated: number;
  studentsSkipped: StudentSkipReason[];
  counsellorsAssigned: number;
  slotsImported: number;
  slotsSkipped: SlotSkipReason[];
}

// The wizard response embeds the created project in the same shape GET/POST /projects
// returns.
interface ApiProjectWizardResult {
  project: ApiProject;
  studentsCreated: number;
  studentsSkipped: StudentSkipReason[];
  counsellorsAssigned: number;
  slotsImported: number;
  slotsSkipped: SlotSkipReason[];
}

// --- Assigning counsellors to an already-existing project (post-creation) ---
// The atomic /projects/wizard endpoint only covers creation, so adding a counsellor to a
// project afterward (e.g. from the project's Sessions page) still goes through the
// standalone assign + slot-import calls below, which can partially succeed.

export interface CounselorAssignFailure {
  name: string;
  reason: string;
}

// POST /sessions/slots/import is one-shot per project: a 409 falls back to POST
// /sessions/slots per counsellor (see assignCounselorsWithSlots) so re-adding counsellors
// after the first upload still imports their availability. `alreadyImported` only ends up
// true when that fallback itself finds nothing new to import (every slot already exists for
// its counsellor). Anything else is a real failure (e.g. 400 for a counsellor that isn't
// assigned to the project) and must reach the user.
export interface SlotImportSummary {
  attempted: number;
  imported: number;
  alreadyImported: boolean;
  error?: string;
}

export interface CounselorAssignResult {
  assigned: number;
  failures: CounselorAssignFailure[];
  slotImport: SlotImportSummary;
}

// Assigns each matched (real-directory) counsellor to the project, then imports their
// availability slots in one shot. A counsellor already tied to a *different* institute is
// rejected by the backend (400) — that's a real failure, not a race, so (unlike the old
// silent catch-and-ignore) it's surfaced instead of masquerading as a clean assignment; only
// a 409 (already assigned to this project) is safely ignored. Slots for a counsellor whose
// assignment failed are skipped — the import endpoint 400s the *entire* batch if any
// counsellor in it isn't assigned to the project yet.
const assignCounselorsWithSlots = async (
  projectId: string,
  counselors: ProjectCounselor[]
): Promise<CounselorAssignResult> => {
  const matched = counselors.filter(c => c.matchStatus === 'matched' && c.directoryId);
  const failures: CounselorAssignFailure[] = [];
  const assignedIds = new Set<string>();

  for (const c of matched) {
    try {
      await apiClient.post(`/counsellors/${c.directoryId}/projects`, { projectId });
      assignedIds.add(c.directoryId!);
    } catch (err) {
      if (getApiErrorStatus(err) === 409) {
        // Already assigned to this project — treat as success.
        assignedIds.add(c.directoryId!);
      } else {
        failures.push({
          name: c.name || c.counsellorCode || c.email || 'Unknown counsellor',
          reason: getApiErrorMessage(err, 'Rejected by the server'),
        });
      }
    }
  }

  const slotPayload: { counsellorId: string; date: string; startTime: string; endTime: string }[] = [];
  for (const c of matched) {
    if (!c.directoryId || !assignedIds.has(c.directoryId)) continue;
    for (const slot of c.slots ?? []) {
      slotPayload.push({
        counsellorId: c.directoryId,
        date: slot.date,
        startTime: slot.startTime,
        endTime: slot.endTime,
      });
    }
  }

  const slotImport: SlotImportSummary = {
    attempted: slotPayload.length,
    imported: 0,
    alreadyImported: false,
  };
  if (slotPayload.length > 0) {
    try {
      await apiClient.post('/sessions/slots/import', { projectId, slots: slotPayload });
      slotImport.imported = slotPayload.length;
    } catch (err) {
      if (getApiErrorStatus(err) === 409) {
        // /sessions/slots/import is a one-shot bulk import per project — a 409 here means
        // *some* sheet was already imported for this project before, not that these
        // particular counsellors' slots exist. That happens on every re-add after the
        // first upload, so fall back to the per-counsellor escape hatch (POST
        // /sessions/slots) instead of silently dropping the new availability.
        const byCounsellor = new Map<string, typeof slotPayload>();
        for (const slot of slotPayload) {
          if (!byCounsellor.has(slot.counsellorId)) byCounsellor.set(slot.counsellorId, []);
          byCounsellor.get(slot.counsellorId)!.push(slot);
        }
        let clashed = false;
        for (const [counsellorId, slots] of byCounsellor) {
          try {
            await apiClient.post('/sessions/slots', {
              projectId,
              counsellorId,
              slots: slots.map(({ date, startTime, endTime }) => ({ date, startTime, endTime })),
            });
            slotImport.imported += slots.length;
          } catch (err2) {
            if (getApiErrorStatus(err2) === 409) {
              clashed = true;
            } else {
              slotImport.error = getApiErrorMessage(err2, 'Rejected by the server');
            }
          }
        }
        slotImport.alreadyImported = slotImport.imported === 0 && clashed && !slotImport.error;
      } else {
        slotImport.error = getApiErrorMessage(err, 'Rejected by the server');
      }
    }
  }

  return { assigned: assignedIds.size, failures, slotImport };
};

export const projectService = {
  // GET /api/v1/projects — no server-side search/pagination, so both are client-side.
  // No `status` → active+closed (excludes soft-deleted); status=DELETED → only deleted.
  getAll: async (filters: ProjectFilterParams = {}): Promise<PaginatedResponse<Project>> => {
    const params: Record<string, string> = {};
    if (filters.status && filters.status !== 'all' && STATUS_TO_API[filters.status]) {
      params.status = STATUS_TO_API[filters.status];
    }
    const { data } = await apiClient.get<ApiProject[]>('/projects', { params });
    let results = data.map(mapProject);

    if (filters.search) {
      const q = filters.search.toLowerCase();
      results = results.filter(
        p => p.name.toLowerCase().includes(q) || p.instituteName.toLowerCase().includes(q)
      );
    }

    const page = filters.page ?? 1;
    const limit = filters.limit ?? 10;
    const total = results.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const start = (page - 1) * limit;
    return { data: results.slice(start, start + limit), total, page, limit, totalPages };
  },

  getById: async (id: string): Promise<Project | undefined> => {
    const { data } = await apiClient.get<ApiProject>(`/projects/${id}`);
    return mapProject(data);
  },

  update: async (id: string, updates: Partial<Project>): Promise<Project> => {
    const body: Record<string, unknown> = {};
    if (updates.name !== undefined) body.name = updates.name;
    if (updates.location !== undefined) body.address = updates.location;
    if (updates.email !== undefined) body.primaryEmail = updates.email;
    if (updates.phone !== undefined) body.contactNumber = normalizePhone(updates.phone);
    if (updates.validFrom !== undefined) body.fromDate = updates.validFrom;
    if (updates.validTo !== undefined) body.toDate = updates.validTo;
    if (updates.status !== undefined && STATUS_TO_API[updates.status]) {
      body.status = STATUS_TO_API[updates.status];
    }
    const { data } = await apiClient.patch<ApiProject>(`/projects/${id}`, body);
    return mapProject(data);
  },

  // DELETE is a soft-delete on the backend (status → DELETED); reversible via restore.
  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/projects/${id}`);
  },

  restore: async (id: string): Promise<Project> => {
    const { data } = await apiClient.patch<ApiProject>(`/projects/${id}/restore`, {});
    return mapProject(data);
  },

  // Full delete: hard-deletes every student on the project (DELETE /students/{id}, which
  // itself cascades to that student's User row, forms, sessions, etc.) and unassigns every
  // counsellor from the project (DELETE /counsellors/{id}/projects/{projectId}, releasing
  // their slots for this project), then hard-deletes the project record itself via
  // DELETE /projects/{id}/purge. This is irreversible — there is no `restore` after this
  // call, unlike plain `delete` (soft-delete) above. `/purge` requires the project to
  // already be CLOSED or DELETED, so we soft-delete it first (idempotent — a no-op if it's
  // already CLOSED/DELETED) and then purge.
  //
  // Each batch uses allSettled (not all) so one failing row can't abort the rest of the
  // batch — a single 404/500 used to reject the whole Promise.all mid-flight, leaving some
  // students hard-deleted while others (and the counsellor unassignment, and the project
  // itself) were never touched. A 404 on a row is treated as already-gone/success, which
  // makes retrying this call after a partial failure safe (already-deleted rows no-op).
  // The project is only soft-deleted/purged once every student and counsellor row is
  // confirmed gone; otherwise this throws with exactly which rows failed, and the project
  // stays active/visible so the failure is diagnosable and the operation can be retried.
  deleteWithDependents: async (id: string): Promise<void> => {
    const isGone = (err: unknown) => err instanceof AxiosError && err.response?.status === 404;

    const [studentsRes, counsellorsRes] = await Promise.all([
      apiClient.get<ApiStudent[]>('/students', { params: { projectId: id } }),
      apiClient.get<ApiCounsellorDir[]>('/counsellors', { params: { projectId: id } }),
    ]);

    const studentResults = await Promise.allSettled(
      studentsRes.data.map(st => apiClient.delete(`/students/${st.id}`))
    );
    const counsellorResults = await Promise.allSettled(
      counsellorsRes.data.map(c => apiClient.delete(`/counsellors/${c.id}/projects/${id}`))
    );

    const failedStudents = studentResults
      .map((r, i) => (r.status === 'rejected' && !isGone(r.reason) ? studentsRes.data[i].id : null))
      .filter((v): v is string => v !== null);
    const failedCounsellors = counsellorResults
      .map((r, i) => (r.status === 'rejected' && !isGone(r.reason) ? counsellorsRes.data[i].id : null))
      .filter((v): v is string => v !== null);

    if (failedStudents.length > 0 || failedCounsellors.length > 0) {
      throw new Error(
        `Project delete incomplete — failed to remove student(s) [${failedStudents.join(', ')}] ` +
          `and/or unassign counsellor(s) [${failedCounsellors.join(', ')}]. The project was left ` +
          `active so this can be retried; already-removed rows will be skipped.`
      );
    }

    await apiClient.delete(`/projects/${id}`);
    await apiClient.delete(`/projects/${id}/purge`);
  },

  // One atomic call: project + student roster + counsellor slots, via the transactional
  // wizard endpoint — either everything lands or nothing does (see CreateProjectResult).
  create: async (payload: CreateProjectPayload): Promise<CreateProjectResult> => {
    const { instituteDetails, students, counselors } = payload;

    // `studentCode` is required by the backend (no longer auto-generated) — taken from
    // the sheet's Student ID column, falling back to a generated placeholder for rows
    // that don't carry one. `className`/`divisionName` are plain free-text fields, no
    // class/division lookup needed.
    const wizardStudents = students.map((s, idx) => {
      const className = (s.grade || 'General').trim();
      const divisionName = (s.division || className).trim();
      const parts = s.name.trim().split(/\s+/);
      const firstName = parts[0] || s.name.trim();
      const lastName = parts.slice(1).join(' ') || firstName;
      return {
        firstName,
        lastName,
        email: s.email,
        mobile: normalizePhone(s.mobile),
        className,
        divisionName,
        parentMobile: normalizePhone(s.parentMobile || s.mobile),
        studentCode: s.studentId?.trim() || `S${String(idx + 1).padStart(4, '0')}`,
        ...(s.parentEmail ? { parentEmail: s.parentEmail } : {}),
        ...(s.parentName ? { fatherName: s.parentName } : {}),
        ...(s.password ? { password: s.password } : {}),
        ...(s.whatsappNumber ? { whatsappNumber: normalizePhone(s.whatsappNumber) } : {}),
      };
    });

    // Assignment is derived from counsellorSlots on the wizard endpoint (grouped by
    // counsellorCode) — a matched counsellor with no slot rows can't be represented here
    // and won't be assigned. Only the (currently unreachable — manual add is disabled in
    // the UI) zero-slot path is affected; every counsellor coming from an availability
    // sheet upload carries at least one slot.
    const counsellorSlots = counselors
      .filter(c => c.matchStatus === 'matched' && c.counsellorCode)
      .flatMap(c =>
        (c.slots ?? []).map(slot => ({
          counsellorCode: c.counsellorCode!,
          date: slot.date,
          startTime: slot.startTime,
          endTime: slot.endTime,
        }))
      );

    const { data } = await apiClient.post<ApiProjectWizardResult>('/projects/wizard', {
      // `code` is admin-supplied and required (no longer auto-generated);
      // address/contactNumber/primaryEmail live directly on the project row.
      project: {
        code: instituteDetails.instituteId.trim(),
        name: instituteDetails.name.trim(),
        address: instituteDetails.location.trim(),
        contactNumber: normalizePhone(instituteDetails.phone),
        primaryEmail: instituteDetails.email,
        fromDate: instituteDetails.validFrom,
        toDate: instituteDetails.validTo,
      },
      students: wizardStudents,
      counsellorSlots,
    }, {
      // Server hashes a password per student, so big rosters take tens of seconds — the
      // default 15s client timeout would report failure for a project that did get created.
      timeout: 180_000,
    });

    return {
      project: mapProject(data.project),
      studentsCreated: data.studentsCreated,
      studentsSkipped: data.studentsSkipped ?? [],
      counsellorsAssigned: data.counsellorsAssigned,
      slotsImported: data.slotsImported,
      slotsSkipped: data.slotsSkipped ?? [],
    };
  },

  // Oversight: GET /sessions/slots?projectId (counsellor availability) + GET
  // /sessions?projectId (bookings) → one CounselorSession per counsellor. Only booked
  // students appear under a counsellor (unbooked slots stay as open time slots).
  // GET /sessions/slots?projectId (counsellor availability) + GET /sessions?projectId
  // (bookings) -> one CounselorSession per counsellor, each carrying that counsellor's
  // schedule rows. A slot supplies the row; the session linked to it (or, for an admin
  // booking made outside the slot inventory, a session with no slot at all) fills in the
  // student side.
  getProjectSessions: async (projectId: string): Promise<CounselorSession[]> => {
    const [slotsRes, sessionsRes, directoryRes, studentsRes] = await Promise.all([
      apiClient.get<ApiSlot[]>('/sessions/slots', { params: { projectId } }),
      apiClient.get<ApiSession[]>('/sessions', { params: { projectId } }),
      // Slots and sessions carry the counsellor's name and code but no contact details;
      // the directory fills the email/phone the counsellor cards show.
      apiClient.get<ApiCounsellorDir[]>('/counsellors', { params: { projectId } }),
      // /sessions' nested `student` doesn't carry className/divisionName — /students does,
      // so grade/class is looked up from here instead of off the session payload.
      apiClient.get<ApiStudent[]>('/students', { params: { projectId } }),
    ]);
    const directory = new Map(directoryRes.data.map(c => [c.id, c]));
    const studentClass = new Map(
      studentsRes.data.map(st => [st.id, formatGrade(st.className, st.divisionName)])
    );
    // Detach is only allowed while the student is at the Session 1 / Session 2 stage — from
    // SESSION_SCHEDULED up to (not including) SESSION_2_COMPLETED. Mirrors the backend rule.
    const detachableStudentIds = new Set(
      studentsRes.data
        .filter(st => DETACHABLE_WORKFLOW_STATUSES.includes(st.workflowStatus))
        .map(st => st.id)
    );

    const activeSessions = sessionsRes.data.filter(sess => sess.status !== 'CANCELLED');
    const sessionById = new Map(activeSessions.map(sess => [sess.id, sess]));

    interface Entry {
      code: string;
      name: string;
      email: string;
      slots: ProjectSlot[];
      timeSlots: TimeSlot[];
      assignedStudents: ProjectStudent[];
    }
    const byCounsellor = new Map<string, Entry>();
    const ensure = (id: string, code: string, name: string, email: string): Entry => {
      const existing = byCounsellor.get(id);
      if (existing) {
        // Later rows can supply details the first one lacked (slots carry no email).
        if (!existing.email && email) existing.email = email;
        if (!existing.code && code) existing.code = code;
        return existing;
      }
      const entry: Entry = { code, name, email, slots: [], timeSlots: [], assignedStudents: [] };
      byCounsellor.set(id, entry);
      return entry;
    };

    const bookingFields = (sess: ApiSession | undefined) => {
      if (!sess) return { isBooked: false };
      // A booked session past its join window (closes at the session's end time) with no
      // join recorded for a party is a no-show even if the backend's own lazy reconciliation
      // (student/counsellorNoShow) hasn't caught up yet — the Join button is what
      // actually records studentJoinedAt/counsellorJoinedAt (POST /sessions/{id}/join),
      // so their absence past the window is the real signal. See sessions.service's
      // hasJoinWindowClosed for the shared rule with the student/counsellor dashboards.
      const joinWindowClosed =
        sess.status !== 'COMPLETED' &&
        hasJoinWindowClosed({ scheduledDate: parseApiDate(sess.scheduledDate), endTime: sess.endTime });
      const counsellorNoShow = Boolean(sess.counsellorNoShow) || (joinWindowClosed && !sess.counsellorJoinedAt);
      const studentNoShow = Boolean(sess.studentNoShow) || (joinWindowClosed && !sess.studentJoinedAt);
      return {
        sessionId: sess.id,
        isBooked: true,
        isMissed: studentNoShow || counsellorNoShow,
        studentNoShow,
        counsellorNoShow,
        attended: Boolean(sess.studentJoinedAt) && Boolean(sess.counsellorJoinedAt),
        studentId: sess.student?.id,
        canDetach: sess.student ? detachableStudentIds.has(sess.student.id) : false,
        studentCode: sess.student?.studentCode,
        studentName: sess.student
          ? formatFullName(sess.student.user.firstName, sess.student.user.lastName)
          : '',
        studentEmail: sess.student?.user.email,
        mobile: sess.student?.mobile,
        grade:
          formatGrade(sess.student?.className, sess.student?.divisionName) ||
          (sess.student ? studentClass.get(sess.student.id) : '') ||
          '',
        sessionType: (sess.sessionNumber === 'SESSION_1' ? 'S1' : 'S2') as 'S1' | 'S2',
        notes: sess.notes ?? undefined,
        meetingLink: sess.meetingLink ?? undefined,
      };
    };

    // Seed from the project's assigned counsellors so one who has been added but hasn't
    // uploaded availability yet still gets a card, then layer slots and bookings on top.
    for (const c of directoryRes.data) {
      ensure(
        c.id,
        c.counsellorCode,
        formatFullName(c.user?.firstName ?? '', c.user?.lastName),
        c.user?.email ?? ''
      );
    }

    for (const slot of slotsRes.data) {
      if (!slot.counsellor) continue;
      const c = slot.counsellor;
      const entry = ensure(
        c.id,
        c.counsellorCode,
        formatFullName(c.user.firstName, c.user.lastName),
        ''
      );
      const slotDate = parseApiDate(slot.slotDate);
      const booking = slot.sessionId ? sessionById.get(slot.sessionId) : undefined;
      entry.slots.push({
        id: slot.id,
        date: formatSlotDate(slotDate),
        time: `${slot.startTime} - ${slot.endTime}`,
        slotDate,
        startTime: slot.startTime,
        endTime: slot.endTime,
        ...bookingFields(booking),
      });
      entry.timeSlots.push({
        id: slot.id,
        time: `${slotDate} ${slot.startTime}-${slot.endTime}`,
        isSelected: slot.status === 'BOOKED',
      });
    }

    // Sessions the slot sheet doesn't account for — an admin booking made with
    // POST /sessions bypasses the slot inventory, so it has no slot row to attach to.
    const slotBackedSessionIds = new Set(
      slotsRes.data.map(slot => slot.sessionId).filter(Boolean) as string[]
    );

    for (const sess of activeSessions) {
      if (!sess.counsellor) continue;
      const c = sess.counsellor;
      const entry = ensure(
        c.id,
        c.counsellorCode,
        formatFullName(c.user.firstName, c.user.lastName),
        c.user.email
      );
      if (sess.student) {
        entry.assignedStudents.push({
          studentId: sess.student.id,
          name: formatFullName(sess.student.user.firstName, sess.student.user.lastName),
          email: sess.student.user.email,
          mobile: sess.student.mobile,
          grade: formatGrade(sess.student.className, sess.student.divisionName) ||
            studentClass.get(sess.student.id) ||
            '',
          sessionDate: sess.scheduledDate ? parseApiDate(sess.scheduledDate) : '',
          timeSlot: `${sess.startTime} - ${sess.endTime}`,
          sessionType: sess.sessionNumber === 'SESSION_1' ? 'S1' : 'S2',
        });
      }
      if (slotBackedSessionIds.has(sess.id)) continue;
      const scheduledDate = sess.scheduledDate ? parseApiDate(sess.scheduledDate) : '';
      entry.slots.push({
        id: `session-${sess.id}`,
        date: formatSlotDate(scheduledDate),
        time: `${sess.startTime} - ${sess.endTime}`,
        slotDate: scheduledDate,
        startTime: sess.startTime,
        endTime: sess.endTime,
        ...bookingFields(sess),
      });
    }

    return Array.from(byCounsellor.entries()).map(([id, v]) => {
      const contact = directory.get(id);
      return {
      id,
      counselorId: id,
      counselorCode: v.code || contact?.counsellorCode || '',
      counselorName: v.name,
      counselorEmail: v.email || contact?.user?.email || '',
      counselorPhone: contact?.mobile ?? '',
      counselorMeetingLink: contact?.meetingLink ?? undefined,
      timeSlots: v.timeSlots,
      slots: v.slots.sort((a, b) =>
        a.slotDate === b.slotDate
          ? a.startTime.localeCompare(b.startTime)
          : a.slotDate.localeCompare(b.slotDate)
      ),
      assignedStudents: v.assignedStudents,
      };
    });
  },

  // GET /students?projectId + GET /sessions?projectId → merge each student's Session 1/2.
  getProjectStudents: async (projectId: string): Promise<ProjectStudentDetail[]> => {
    const [studentsRes, sessionsRes] = await Promise.all([
      apiClient.get<ApiStudent[]>('/students', { params: { projectId } }),
      apiClient.get<ApiSession[]>('/sessions', { params: { projectId } }),
    ]);
    const byStudent = new Map<string, { s1?: ApiSession; s2?: ApiSession }>();
    for (const sess of sessionsRes.data) {
      const e = byStudent.get(sess.studentId) ?? {};
      if (sess.sessionNumber === 'SESSION_1') e.s1 = sess;
      else if (sess.sessionNumber === 'SESSION_2') e.s2 = sess;
      byStudent.set(sess.studentId, e);
    }
    const mapSess = (sess: ApiSession | undefined, num: 1 | 2): StudentSessionDetail =>
      sess
        ? {
            id: sess.id,
            sessionNumber: num,
            status: SESSION_STATUS[sess.status] ?? 'pending',
            date: sess.scheduledDate ? parseApiDate(sess.scheduledDate) : '',
            timeSlot: sess.startTime ? `${sess.startTime} - ${sess.endTime}` : '',
            counselorId: sess.counsellor?.counsellorCode,
            counselorName: sess.counsellor
              ? formatFullName(sess.counsellor.user.firstName, sess.counsellor.user.lastName)
              : '',
            counselorEmail: sess.counsellor?.user.email ?? '',
          }
        : { sessionNumber: num, status: 'pending', date: '', timeSlot: '', counselorName: '', counselorEmail: '' };

    return studentsRes.data.map(st => {
      // A discontinued student has left the project — never 🚩-flag them, even if the
      // stageInfo flag is stale.
      const discontinued = Boolean(st.isDiscontinued) || st.stageInfo?.stage === 'DISCONTINUED';
      const session1 = mapSess(byStudent.get(st.id)?.s1, 1);
      const session2 = mapSess(byStudent.get(st.id)?.s2, 2);
      const assignedSession = session1.counselorName ? session1 : session2;
      const className = st.className ?? '';
      const divisionName = st.divisionName ?? '';
      return {
        id: st.id,
        studentId: st.studentCode,
        name: formatFullName(st.user.firstName, st.user.lastName),
        email: st.user.email,
        mobile: st.mobile,
        whatsappNumber: st.whatsappNumber || undefined,
        parentMobile: st.parentMobile,
        grade: formatGrade(className, divisionName),
        className,
        division: divisionName,
        parentEmail: st.parentEmail ?? '',
        parentName: st.fatherName ?? '',
        // Prefer the backend's derived stage label + live 🚩 flag; fall back to the coarse
        // workflowStatus map if stageInfo isn't present (older backend).
        stage: st.stageInfo?.stageLabel ?? WORKFLOW_STAGE[st.workflowStatus] ?? st.workflowStatus,
        stageCompletedDate: st.stageInfo?.stageEnteredAt
          ? st.stageInfo.stageEnteredAt.slice(0, 10)
          : undefined,
        daysInStage: st.stageInfo?.ageDays,
        isFlagged: !discontinued && (st.stageInfo?.flagged ?? false),
        flagReason: discontinued ? null : st.stageInfo?.flagReason ?? null,
        counselorId: assignedSession.counselorId,
        counselorName: assignedSession.counselorName || undefined,
        session1,
        session2,
      };
    });
  },

  // Add (POST /students) or edit (PATCH /students/{id}) a single student on a project.
  // A student with no `id` is a new row. `studentCode` is only sent when the admin typed
  // one in; left out otherwise so the backend generates the next one in sequence (S0001, S0002, ...).
  //
  // Email is only sent on create: PATCH /students/{id} has no `email` field — the login
  // address lives on the User row and there's no admin endpoint to change it — so an
  // edited email is reported back to the caller rather than silently dropped.
  saveProjectStudent: async (
    projectId: string,
    student: ProjectStudentDetail
  ): Promise<SaveStudentResult> => {
    const parts = student.name.trim().split(/\s+/);
    const firstName = parts[0] || student.name.trim();
    // The backend requires a non-empty lastName; a single-word name repeats it.
    const lastName = parts.slice(1).join(' ') || firstName;
    const className = (student.className || student.grade || 'General').trim();
    const divisionName = (student.division || className).trim();

    if (!student.id) {
      await apiClient.post('/students', {
        firstName,
        lastName,
        email: student.email,
        mobile: normalizePhone(student.mobile),
        projectId,
        className,
        divisionName,
        // parentMobile is required by the backend and a project sheet may only carry one
        // contact number, so the student's own mobile stands in when parent mobile is
        // missing. parentEmail has no such fallback — left unset when not supplied,
        // rather than duplicating the student's own login email onto the parent contact.
        parentMobile: normalizePhone(student.parentMobile || student.mobile),
        // Required by the backend (no longer auto-generated) — the Add Student form
        // validates this is filled in before calling here.
        studentCode: (student.studentId || '').trim(),
        ...(student.parentEmail ? { parentEmail: student.parentEmail } : {}),
        ...(student.parentName ? { fatherName: student.parentName } : {}),
        ...(student.whatsappNumber
          ? { whatsappNumber: normalizePhone(student.whatsappNumber) }
          : {}),
      });
      return { emailChangeIgnored: false };
    }

    const { data: current } = await apiClient.get<ApiStudent>(`/students/${student.id}`);
    const body: Record<string, unknown> = {
      firstName,
      lastName,
      mobile: normalizePhone(student.mobile),
    };
    if (student.parentMobile) body.parentMobile = normalizePhone(student.parentMobile);
    if (student.parentEmail) body.parentEmail = student.parentEmail;
    if (student.parentName) body.fatherName = student.parentName;
    if (student.whatsappNumber) body.whatsappNumber = normalizePhone(student.whatsappNumber);

    // Only send class/division when they actually changed.
    if (!sameName(current.className, className)) body.className = className;
    if (!sameName(current.divisionName, divisionName)) body.divisionName = divisionName;

    await apiClient.patch(`/students/${student.id}`, body);
    return {
      emailChangeIgnored:
        Boolean(student.email.trim()) &&
        !sameName(current.user.email, student.email),
    };
  },

  // "Retest" — DELETE /students/{id}. Student cascade-deletes to its User row plus every
  // dependent record (pre-counselling forms, assessment result, sessions, etc — see
  // db-design.md's `Student`/`Session` cascade notes), so the student's login and all
  // progress are gone. The institute re-adds them (same email) to start over from scratch.
  deleteProjectStudent: async (studentId: string): Promise<void> => {
    await apiClient.delete(`/students/${studentId}`);
  },

  // "Discontinued" — POST /students/{id}/discontinue (admin). Not a delete: the backend
  // only sets `isDiscontinued`, after which `stageInfo` reads "Discontinued" and is never
  // 🚩-flagged. Stage/flag are computed server-side, so a PATCH can't change them. 409 if
  // the student is already discontinued.
  discontinueProjectStudent: async (studentId: string): Promise<void> => {
    await apiClient.post(`/students/${studentId}/discontinue`, {});
  },

  // Follow-up "Completed" — POST /students/{id}/follow-up (admin). The 🚩 flag is computed
  // server-side from the clock, so it only clears once the backend records the follow-up
  // (it stays off for 2 days, then re-flags if the student is still stuck).
  markFollowUpCompleted: async (studentId: string): Promise<void> => {
    await apiClient.post(`/students/${studentId}/follow-up`, {});
  },

  // ---- Schedule writes (admin oversight of a project's sessions) ----

  // Admin manual booking — POST /sessions. This is the documented escape hatch outside
  // the student-driven blind booking flow. If the counsellor has a slot at that time the
  // backend claims it (BOOKED + linked), so the booking fills that slot's row; a time
  // with no slot is surfaced as its own schedule row.
  assignStudentToSlot: async (input: {
    studentId: string;
    counsellorId: string;
    sessionType: 'S1' | 'S2';
    date: string;
    startTime: string;
    endTime: string;
  }): Promise<void> => {
    await apiClient.post('/sessions', {
      studentId: input.studentId,
      counsellorId: input.counsellorId,
      sessionNumber: input.sessionType === 'S1' ? 'SESSION_1' : 'SESSION_2',
      date: input.date,
      startTime: input.startTime,
      endTime: input.endTime,
    });
  },

  // POST /sessions/students/{id}/detach — cancels the student's Session 1 and Session 2
  // together (even if Session 1 is already done), rolls the student back to booking and
  // releases any slot they held. A session an admin booked with POST
  // /sessions never sat on a slot, so cancelling it would leave nothing on the counsellor's
  // schedule; recreate an OPEN slot at each freed time (when the counsellor has none there)
  // so the slot stays available to assign to someone else.
  detachStudent: async (projectId: string, studentId: string): Promise<void> => {
    const cancelled = await sessionsService.detach(studentId);
    for (const sess of cancelled) {
      try {
        const existing = await sessionsService.getSlots({ projectId, counsellorId: sess.counsellorId });
        if (existing.some(sl => sl.date === sess.scheduledDate && sl.startTime === sess.startTime)) continue;
        await apiClient.post('/sessions/slots', {
          projectId,
          counsellorId: sess.counsellorId,
          slots: [{ date: sess.scheduledDate, startTime: sess.startTime, endTime: sess.endTime }],
        });
      } catch {
        // Best effort — the detach itself already succeeded; a 409 just means the slot exists.
      }
    }
  },

  // DELETE /sessions/slots/{id} — remove one of a counsellor's open (unbooked) availability
  // slots. The backend 409s for a booked slot (cancel its session first).
  deleteSlot: async (slotId: string): Promise<void> => {
    await apiClient.delete(`/sessions/slots/${slotId}`);
  },

  // POST /sessions/{id}/reschedule — same counsellor, new date/time. Releases the old
  // slot back to OPEN and claims the new one.
  rescheduleSession: async (
    sessionId: string,
    date: string,
    startTime: string
  ): Promise<void> => {
    await apiClient.post(`/sessions/${sessionId}/reschedule`, {
      date,
      startTime,
      initiatedBy: 'ADMIN',
    });
  },

  // DELETE /counsellors/{id}/projects/{projectId} — unassigns without touching the
  // counsellor account.
  unassignCounsellorFromProject: async (
    counsellorId: string,
    projectId: string
  ): Promise<void> => {
    await apiClient.delete(`/counsellors/${counsellorId}/projects/${projectId}`);
  },

  // POST /counsellors/{id}/projects — assigns an existing counsellor to the project.
  assignCounsellorToProject: async (
    counsellorId: string,
    projectId: string
  ): Promise<void> => {
    await apiClient.post(`/counsellors/${counsellorId}/projects`, { projectId });
  },

  // Assigns a batch of matched (directory) counsellors to an existing project and imports
  // their availability slots in one shot — the same flow the create wizard uses.
  assignCounselorsToProject: (
    projectId: string,
    counselors: ProjectCounselor[]
  ): Promise<CounselorAssignResult> => assignCounselorsWithSlots(projectId, counselors),

  // Real counsellor directory (GET /counsellors) — for matching availability-sheet
  // uploads (by Counsellor ID) and manual adds (by email) in the project wizard.
  getCounsellorDirectory: async (): Promise<
    { id: string; counsellorCode: string; name: string; email: string; mobile: string }[]
  > => {
    const { data } = await apiClient.get<ApiCounsellorDir[]>('/counsellors');
    return data.map(c => ({
      id: c.id,
      counsellorCode: c.counsellorCode,
      name: `${c.user?.firstName ?? ''} ${c.user?.lastName ?? ''}`.trim(),
      email: c.user?.email ?? '',
      mobile: c.mobile ?? '',
    }));
  },

  // Matches uploaded/typed counsellors against the real directory (GET /counsellors) by
  // email, carrying the matched id through as `directoryId` — that id is what the project
  // assignment endpoint needs, so an unmatched row can't be assigned.
  validateCounselors: async (
    counselors: Omit<ProjectCounselor, 'matchStatus'>[]
  ): Promise<ProjectCounselor[]> => {
    const directory = await projectService.getCounsellorDirectory();
    const byEmail = new Map(directory.map(c => [c.email.toLowerCase().trim(), c]));
    return counselors.map(c => {
      const match = byEmail.get(c.email.toLowerCase().trim());
      return {
        ...c,
        matchStatus: match ? ('matched' as const) : ('new' as const),
        directoryId: match?.id ?? c.directoryId,
        counsellorCode: match?.counsellorCode ?? c.counsellorCode,
      };
    });
  },

  // POST /students/check-duplicates — searches by email/studentCode/mobile across ALL
  // projects (those fields are globally unique), so a re-uploaded student is caught at
  // upload time instead of surfacing as a POST /students rejection at project submission.
  // Adds a roster to an EXISTING project. The backend only has a bulk endpoint for the
  // create-project wizard, so this posts one POST /students per row (small concurrency —
  // the server hashes a password per student) and reports which rows landed vs. failed,
  // rather than aborting on the first error. A student's `studentCode` / email / mobile
  // are globally unique, so a clash comes back as a per-row failure.
  addStudentsToProject: async (
    projectId: string,
    students: ProjectStudent[]
  ): Promise<{ created: number; failed: { student: ProjectStudent; reason: string }[] }> => {
    const failed: { student: ProjectStudent; reason: string }[] = [];
    let created = 0;
    let next = 0;

    const worker = async () => {
      while (next < students.length) {
        const student = students[next++];
        const parts = student.name.trim().split(/\s+/);
        const firstName = parts[0] || student.name.trim();
        const lastName = parts.slice(1).join(' ') || firstName;
        const className = student.grade.trim();
        const divisionName = (student.division || className).trim();
        try {
          await apiClient.post(
            '/students',
            {
              firstName,
              lastName,
              email: student.email,
              mobile: normalizePhone(student.mobile),
              projectId,
              className,
              divisionName,
              // Same fallback as the wizard: parentMobile is required by the backend.
              parentMobile: normalizePhone(student.parentMobile || student.mobile),
              studentCode: student.studentId?.trim() ?? '',
              ...(student.parentEmail ? { parentEmail: student.parentEmail } : {}),
              ...(student.parentName ? { fatherName: student.parentName } : {}),
              ...(student.password ? { password: student.password } : {}),
              ...(student.whatsappNumber
                ? { whatsappNumber: normalizePhone(student.whatsappNumber) }
                : {}),
            },
            { timeout: 60_000 }
          );
          created += 1;
        } catch (err) {
          failed.push({ student, reason: getApiErrorMessage(err, 'Could not create this student.') });
        }
      }
    };

    await Promise.all(Array.from({ length: Math.min(4, students.length) }, worker));
    return { created, failed };
  },

  checkDuplicateStudents: async (
    students: ProjectStudent[]
  ): Promise<StudentDuplicateCheckResult[]> => {
    const { data } = await apiClient.post<{ results: ApiDuplicateCheckResult[] }>(
      '/students/check-duplicates',
      {
        students: students.map(s => ({
          email: s.email || undefined,
          studentCode: s.studentId || undefined,
          mobile: s.mobile ? normalizePhone(s.mobile) : undefined,
        })),
      }
    );
    return data.results.map(r => ({
      index: r.index,
      isDuplicate: r.isDuplicate,
      matches: r.matches.map(m => ({
        field: m.field,
        value: m.value,
        projectName: m.projectName,
      })),
    }));
  },
};
