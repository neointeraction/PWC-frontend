import React, { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  // RiDownloadLine,
  RiTimeLine,
  RiDeleteBinLine,
  RiArrowLeftLine,
  RiCloseCircleLine,
  RiSearchLine,
  RiFlag2Fill,
  RiFlag2Line,
  RiFileExcel2Line,
  RiUserAddLine,
  RiUploadCloud2Line,
  RiCalendarLine,
} from 'react-icons/ri';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { Select } from '@/components/Select';
import { Table, Column } from '@/components/Table';
import { AlertModal, Tooltip } from '@/components';
import { Loader } from '@/components/Loader';
import { projectService } from '@/services/project.service';
import { ProjectStudentDetail } from '@/types/project.types';
import { useToast } from '@/hooks';
import { ROUTES } from '@/constants';
import { formatDate, getApiErrorMessage } from '@/utils';
import { EditProjectModal } from '../components/EditProjectModal';
import { EditStudentModal } from '../ProjectStudentsPage/EditStudentModal';
import { StudentFollowUpModal } from '../components/StudentFollowUpModal';
import { BulkUploadStudentsModal } from '../components/BulkUploadStudentsModal';
import { buildCounselorChartReport, buildCounselorFeedbackRatingReport } from './projectReports';
import { downloadXlsxFromAoa } from '@/utils/exportXlsx';
import {
  DashboardContainer,
  ProjectTopHeaderCard,
  TopHeaderLeft,
  BackIconButton,
  ProjectIdentity,
  ProjectTitleRow,
  ProjectInstituteTitle,
  InstCodeBadge,
  StatusPill,
  LocationAndPeriod,
  PeriodText,
  TopHeaderActions,
  OverviewStatsGrid,
  OverviewCard,
  OverviewCardLabel,
  OverviewCardValue,
  FilterBar,
  FiltersLeft,
  FiltersRight,
  SearchWrapper,
  StudentNameButton,
  StageCellWrapper,
  CounselorWrapper,
  CounselorIdBadge,
  DateCellWrapper,
  FlagIconWrapper,
  FlagFilterButton,
  ToolbarIconButton,
  ExportMenuWrapper,
  ExportMenu,
  ExportMenuItem,
} from './ProjectDashboardPage.styles';

// Kept in sync with the backend's live-computed `stageInfo.stageLabel` values (see
// StudentWorkflowStatus in types/student.types.ts) — every label a student's stage can
// actually resolve to needs an entry here, or it falls out of the filter dropdown and
// out of the stage-wise summary's intended order in the exported report.
export const PROJECT_STAGES_OPTIONS = [
  { value: 'all', label: 'All Stages' },
  { value: 'Invited', label: 'Invited' },
  { value: 'Login Activated', label: 'Login Activated' },
  { value: 'Profile Completed', label: 'Profile Completed' },
  { value: 'Pre-Counselling — Student', label: 'Pre-Counselling — Student' },
  { value: 'Pre-Counselling — Parent', label: 'Pre-Counselling — Parent' },
  { value: 'Assessment Completed', label: 'Assessment Completed' },
  { value: 'Session Booked', label: 'Session Booked' },
  { value: 'Session Cancelled', label: 'Session Cancelled' },
  { value: 'Session 1 Completed', label: 'Session 1 Completed' },
  { value: 'Counsellor Feedback Report', label: 'Counsellor Feedback Report' },
  { value: 'Session 2 Completed', label: 'Session 2 Completed' },
  { value: 'Feedback — Student', label: 'Feedback — Student' },
  { value: 'Feedback — Parent', label: 'Feedback — Parent' },
  { value: 'Report Downloaded', label: 'Report Downloaded' },
];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// "2026-08-01" -> "01 Aug, 2026". Parsed by parts rather than through `new Date` so a
// date-only string doesn't shift a day in timezones behind UTC.
const formatBannerDate = (ymd?: string): string => {
  if (!ymd) return '—';
  const [y, m, d] = ymd.split('-');
  if (!y || !m || !d) return ymd;
  return `${d} ${MONTHS[Number(m) - 1] ?? m}, ${y}`;
};

const MS_PER_DAY = 24 * 60 * 60 * 1000;

// Date-only strings are pinned to UTC midnight on both sides of every subtraction below,
// so a day is never gained or lost to the local timezone.
const parseYmd = (ymd?: string): number | null => {
  if (!ymd) return null;
  const [y, m, d] = ymd.split('-').map(Number);
  if (!y || !m || !d) return null;
  return Date.UTC(y, m - 1, d);
};

const todayUtc = (): number => {
  const now = new Date();
  return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
};

// The project window, counting both the first and last day.
const totalDays = (from?: string, to?: string): number | null => {
  const start = parseYmd(from);
  const end = parseYmd(to);
  if (start === null || end === null || end < start) return null;
  return Math.round((end - start) / MS_PER_DAY) + 1;
};

// Whole days left in the project window: the full window before it starts, counting
// down as days elapse, 0 once it has closed. Never exceeds totalDays.
const remainingDays = (from?: string, to?: string): number | null => {
  const start = parseYmd(from);
  const end = parseYmd(to);
  if (start === null || end === null || end < start) return null;
  const total = Math.round((end - start) / MS_PER_DAY) + 1;
  const elapsed = Math.max(0, Math.min(total, Math.round((todayUtc() - start) / MS_PER_DAY)));
  return total - elapsed;
};

export const ProjectDashboardPage: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const toast = useToast();

  const { data: project, isLoading: isProjectLoading } = useQuery({
    queryKey: ['project', projectId],
    queryFn: () => projectService.getById(projectId as string),
    enabled: Boolean(projectId),
  });

  const isProjectClosed = project?.status === 'closed';
  const projectTotalDays = totalDays(project?.validFrom, project?.validTo);
  const projectRemainingDays = remainingDays(project?.validFrom, project?.validTo);

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isCloseModalOpen, setIsCloseModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  // Table Filters State
  const [searchQuery, setSearchQuery] = useState('');
  const [stageFilter, setStageFilter] = useState('all');
  const [isFlagFilterActive, setIsFlagFilterActive] = useState(false);
  const [page, setPage] = useState(1);
  const [editingStudent, setEditingStudent] = useState<ProjectStudentDetail | null>(null);
  const [viewingStudent, setViewingStudent] = useState<ProjectStudentDetail | null>(null);
  const [isAddStudentModalOpen, setIsAddStudentModalOpen] = useState(false);
  const [isBulkUploadOpen, setIsBulkUploadOpen] = useState(false);
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
  const [exportingReport, setExportingReport] = useState<
    'student' | 'counselorChart' | 'counselorFeedback' | null
  >(null);
  const exportMenuRef = useRef<HTMLDivElement>(null);
  const limit = 10;

  useEffect(() => {
    if (!isExportMenuOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(event.target as Node)) {
        setIsExportMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isExportMenuOpen]);

  const { data: students = [], isLoading } = useQuery({
    queryKey: ['projectStudents', projectId],
    queryFn: () => projectService.getProjectStudents(projectId as string),
    enabled: Boolean(projectId),
  });

  const updateMutation = useMutation({
    mutationFn: (updatedStudent: ProjectStudentDetail) =>
      projectService.saveProjectStudent(projectId as string, updatedStudent),
    onSuccess: result => {
      queryClient.invalidateQueries({ queryKey: ['projectStudents', projectId] });
      // The Total Students card reads the project's `_count`, not the student list.
      queryClient.invalidateQueries({ queryKey: ['project', projectId] });
      toast.success('Student Saved', 'Student information updated successfully.');
      // PATCH /students/{id} has no email field, so an edited address never reached the
      // backend — say so rather than letting the success toast imply it saved.
      if (result.emailChangeIgnored) {
        toast.warning(
          'Email Not Changed',
          "A student's login email can't be edited here — every other change was saved."
        );
      }
      setEditingStudent(null);
      setIsAddStudentModalOpen(false);
    },
    onError: err => {
      toast.error('Save Failed', getApiErrorMessage(err, 'Could not update student details.'));
    },
  });

  const retestMutation = useMutation({
    mutationFn: (studentToRetest: ProjectStudentDetail) =>
      projectService.deleteProjectStudent(studentToRetest.id),
    onSuccess: (_result, studentToRetest) => {
      queryClient.invalidateQueries({ queryKey: ['projectStudents', projectId] });
      queryClient.invalidateQueries({ queryKey: ['project', projectId] });
      toast.success(
        'Student Removed for Retest',
        `${studentToRetest.name}'s details were deleted. Add them again to restart the process.`
      );
      setViewingStudent(null);
    },
    onError: err => {
      toast.error('Retest Failed', getApiErrorMessage(err, 'Could not delete student for retest.'));
    },
  });

  const discontinueMutation = useMutation({
    mutationFn: (studentToDiscontinue: ProjectStudentDetail) =>
      projectService.discontinueProjectStudent(studentToDiscontinue.id),
    onSuccess: (_result, studentToDiscontinue) => {
      queryClient.invalidateQueries({ queryKey: ['projectStudents', projectId] });
      queryClient.invalidateQueries({ queryKey: ['project', projectId] });
      toast.warning(
        'Student Discontinued',
        `${studentToDiscontinue.name} marked as Discontinued and removed from active follow-up.`
      );
      setViewingStudent(null);
    },
    onError: err => {
      toast.error('Discontinue Failed', getApiErrorMessage(err, 'Could not discontinue student.'));
    },
  });

  const handleExtendProject = () => {
    setIsEditModalOpen(true);
  };

  // PATCH /projects/{id} with status CLOSED — the soft close that also gates
  // student/parent submissions on the backend.
  const closeMutation = useMutation({
    mutationFn: () => projectService.update(projectId as string, { status: 'closed' }),
    onSuccess: updated => {
      queryClient.invalidateQueries({ queryKey: ['project', projectId] });
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      queryClient.invalidateQueries({ queryKey: ['projects-stats'] });
      setIsCloseModalOpen(false);
      toast.success('Project Closed', `"${updated.name}" has been marked as completed.`);
    },
    onError: () => {
      toast.error('Close Failed', 'Could not close this project. Please try again.');
    },
  });

  // Hard-deletes the project's students and unassigns its counsellors before soft-
  // deleting the project record itself; see projectService.deleteWithDependents.
  const deleteMutation = useMutation({
    mutationFn: () => projectService.deleteWithDependents(projectId as string),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      queryClient.invalidateQueries({ queryKey: ['projects-stats'] });
      setIsDeleteModalOpen(false);
      toast.warning('Project Deleted', `${project?.name ?? 'Project'} has been removed.`);
      navigate(ROUTES.PROJECTS);
    },
    onError: () => {
      toast.error('Delete Failed', 'Could not delete this project. Please try again.');
    },
  });

  const handleConfirmClose = () => closeMutation.mutate();

  const handleConfirmDelete = () => {
    if (project?.status !== 'closed') {
      toast.error('Project Must Be Closed', 'Close this project before deleting it.');
      setIsDeleteModalOpen(false);
      return;
    }
    deleteMutation.mutate();
  };

  const handleCreateNewStudent = () => {
    const newStd: ProjectStudentDetail = {
      id: '',
      studentId: '',
      name: '',
      email: '',
      mobile: '',
      grade: 'Grade 11',
      counselorId: '',
      counselorName: '',
      stage: 'Login Activated',
      stageCompletedDate: new Date().toISOString().slice(0, 10),
      daysInStage: 0,
      isFlagged: false,
    };
    setEditingStudent(newStd);
    setIsAddStudentModalOpen(true);
  };

  const handleExportStudentReport = () => {
    // Generate stage-wise distribution summary
    const stageCounts: Record<string, number> = {};
    PROJECT_STAGES_OPTIONS.filter(opt => opt.value !== 'all').forEach(opt => {
      stageCounts[opt.value] = 0;
    });

    students.forEach(s => {
      const stg = s.stage || 'Login Activated';
      stageCounts[stg] = (stageCounts[stg] || 0) + 1;
    });

    const flaggedCount = students.filter(s => s.isFlagged).length;

    const aoa: (string | number | null | undefined)[][] = [
      ['PROJECT STUDENTS STAGE REPORT'],
      ['Project Name', project?.name ?? ''],
      ['Institution', project?.instituteName ?? ''],
      ['Total Enrolled Students', students.length],
      ['Total Overdue Flagged (>2 Days Inactive)', flaggedCount],
      [],
      ['STAGE-WISE DISTRIBUTION SUMMARY'],
      ['Stage Name', 'Student Count'],
      ...Object.entries(stageCounts).map(([stageName, count]) => [stageName, count]),
      [],
      ['STUDENT-LEVEL DETAIL LIST'],
      [
        'Student ID',
        'Student Name',
        'Grade / Class',
        'Counselor ID',
        'Counselor Name',
        'Current Stage',
        'Stage Date',
        'Days In Stage',
        'Follow-up Flag (>2 Days)',
      ],
      ...filteredStudents.map(s => [
        s.studentId || s.id,
        s.name,
        s.grade,
        s.counselorId || '—',
        s.counselorName || s.session1?.counselorName || '—',
        s.stage || 'Login Activated',
        s.stageCompletedDate || s.session1?.date || '—',
        s.daysInStage ?? '—',
        s.isFlagged ? 'FLAGGED (>2 Days Inactive)' : 'On Track',
      ]),
    ];

    downloadXlsxFromAoa(
      `${(project?.name ?? 'Project').replace(/\s+/g, '_')}_Student_Details_Report`,
      'Student Details',
      aoa
    );
    toast.success('Report Export Started', 'Downloaded student details report (.xlsx).');
  };

  // Per-student counsellor chart (pre-counselling + computed assessment + SCRI) — real
  // .xlsx matching docs/Class 910_Counsellor Chart(4analytics).xlsx.
  const handleExportCounselorChart = async () => {
    setExportingReport('counselorChart');
    try {
      await buildCounselorChartReport(project, students);
      toast.success('Report Export Started', 'Downloaded counselor chart report (.xlsx).');
    } catch (err) {
      toast.error('Export Failed', getApiErrorMessage(err, 'Could not generate the counselor chart report.'));
    } finally {
      setExportingReport(null);
    }
  };

  // Raw per-question feedback form answers — real .xlsx matching
  // docs/Class 910_Counsellor Feedback Rating.xlsx.
  const handleExportCounselorFeedback = async () => {
    setExportingReport('counselorFeedback');
    try {
      await buildCounselorFeedbackRatingReport(project, students);
      toast.success('Report Export Started', 'Downloaded counselor feedback rating report (.xlsx).');
    } catch (err) {
      toast.error(
        'Export Failed',
        getApiErrorMessage(err, 'Could not generate the counselor feedback rating report.')
      );
    } finally {
      setExportingReport(null);
    }
  };

  const totalFlaggedCount = students.filter(s => s.isFlagged).length;

  const filteredStudents = students.filter(std => {
    if (isFlagFilterActive && !std.isFlagged) return false;
    if (stageFilter !== 'all' && std.stage !== stageFilter) return false;

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        std.name.toLowerCase().includes(q) ||
        (std.studentId && std.studentId.toLowerCase().includes(q)) ||
        (std.grade && std.grade.toLowerCase().includes(q)) ||
        (std.stage && std.stage.toLowerCase().includes(q)) ||
        (std.counselorId && std.counselorId.toLowerCase().includes(q)) ||
        (std.counselorName && std.counselorName.toLowerCase().includes(q)) ||
        std.email.toLowerCase().includes(q) ||
        std.mobile.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const columns: Column<ProjectStudentDetail>[] = [
    {
      key: 'studentId',
      header: 'Student ID',
      width: '120px',
      render: row => row.studentId || `ST${100 + (parseInt(row.id.replace(/\D/g, ''), 10) || 1)}`,
    },
    {
      key: 'name',
      header: 'Student Name',
      width: '200px',
      render: row => (
        <StudentNameButton
          type="button"
          onClick={() => setViewingStudent(row)}
          aria-label={`View details for ${row.name}`}
        >
          {row.name}
        </StudentNameButton>
      ),
    },
    {
      key: 'counselor',
      header: 'Counselor',
      width: '230px',
      render: row =>
        row.counselorId || row.counselorName || row.session1?.counselorName ? (
          <CounselorWrapper>
            {row.counselorId && <CounselorIdBadge>{row.counselorId}</CounselorIdBadge>}
            <span>{row.counselorName || row.session1?.counselorName}</span>
          </CounselorWrapper>
        ) : (
          <span>—</span>
        ),
    },
    {
      key: 'currentStage',
      header: 'Current Stage',
      width: '240px',
      render: row => (
        <StageCellWrapper>
          <span>{row.stage || 'Login Activated'}</span>
          {row.isFlagged && (
            <Tooltip
              content={
                row.flagReason === 'MISSED_SESSION'
                  ? 'Flagged: missed session — needs follow-up'
                  : row.flagReason === 'IDLE'
                  ? 'Flagged: idle too long — needs follow-up'
                  : 'Flagged for admin follow-up'
              }
            >
              <span>
                <RiFlag2Line size={15} style={{ color: '#EF4444', verticalAlign: '-2px' }} />
              </span>
            </Tooltip>
          )}
        </StageCellWrapper>
      ),
    },
    {
      key: 'stageCompletedDate',
      header: 'Stage Date',
      width: '180px',
      render: row => {
        const rawDate = row.stageCompletedDate || row.session1?.date;
        return (
          <DateCellWrapper>
            <RiCalendarLine size={14} style={{ color: '#6B7280', flexShrink: 0 }} />
            <span>{rawDate ? formatDate(rawDate) : '—'}</span>
            {row.isFlagged && (
              <Tooltip
                content={`Stage inactive for ${row.daysInStage || 3} days (> 2 days threshold) — follow up required`}
              >
                <FlagIconWrapper>
                  <RiFlag2Fill size={16} />
                </FlagIconWrapper>
              </Tooltip>
            )}
          </DateCellWrapper>
        );
      },
    },
  ];

  if (isProjectLoading) return <Loader />;

  return (
    <DashboardContainer>
      {/* Top Project Identity Banner */}
      <ProjectTopHeaderCard>
        <TopHeaderLeft>
          <BackIconButton
            type="button"
            onClick={() => navigate(ROUTES.PROJECTS)}
            aria-label="Back to Projects"
          >
            <RiArrowLeftLine size={18} />
          </BackIconButton>

          <ProjectIdentity>
            <ProjectTitleRow>
              <ProjectInstituteTitle>{project?.instituteName}</ProjectInstituteTitle>
              {project?.code && <InstCodeBadge>{project.code}</InstCodeBadge>}
              <StatusPill $isClosed={isProjectClosed}>
                {isProjectClosed ? 'Completed' : 'Ongoing'}
              </StatusPill>
            </ProjectTitleRow>
            <LocationAndPeriod>
              {project?.location && (
                <>
                  <span>{project.location}</span>
                  <span>•</span>
                </>
              )}
              <PeriodText>
                Period : {formatBannerDate(project?.validFrom)} –{' '}
                {formatBannerDate(project?.validTo)}
              </PeriodText>
            </LocationAndPeriod>
          </ProjectIdentity>
        </TopHeaderLeft>

        <TopHeaderActions>
          <ExportMenuWrapper ref={exportMenuRef}>
            <Tooltip content="Export Reports">
              <ToolbarIconButton
                type="button"
                $variant="excel"
                onClick={() => setIsExportMenuOpen(prev => !prev)}
                aria-label="Export Reports"
                aria-haspopup="true"
                aria-expanded={isExportMenuOpen}
              >
                <RiFileExcel2Line size={18} />
              </ToolbarIconButton>
            </Tooltip>

            {isExportMenuOpen && (
              <ExportMenu>
                <ExportMenuItem
                  type="button"
                  disabled={exportingReport !== null}
                  onClick={() => {
                    handleExportStudentReport();
                    setIsExportMenuOpen(false);
                  }}
                >
                  Student details report
                </ExportMenuItem>
                <ExportMenuItem
                  type="button"
                  disabled={exportingReport !== null}
                  onClick={async () => {
                    setIsExportMenuOpen(false);
                    await handleExportCounselorChart();
                  }}
                >
                  Counselor chart report
                </ExportMenuItem>
                <ExportMenuItem
                  type="button"
                  disabled={exportingReport !== null}
                  onClick={async () => {
                    setIsExportMenuOpen(false);
                    await handleExportCounselorFeedback();
                  }}
                >
                  Counselor feedback rating report
                </ExportMenuItem>
              </ExportMenu>
            )}
          </ExportMenuWrapper>

          <Button
            variant="secondary"
            size="sm"
            leftIcon={<RiTimeLine size={16} />}
            onClick={handleExtendProject}
          >
            Extend Project
          </Button>
          {!isProjectClosed && (
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<RiCloseCircleLine size={16} />}
              onClick={() => setIsCloseModalOpen(true)}
            >
              Close Project
            </Button>
          )}
          {isProjectClosed && (
            <Button
              variant="danger"
              size="sm"
              leftIcon={<RiDeleteBinLine size={16} />}
              onClick={() => setIsDeleteModalOpen(true)}
            >
              Delete project
            </Button>
          )}
          {/* <Button
            variant="primary"
            size="sm"
            leftIcon={<RiDownloadLine size={16} />}
            onClick={handleExportStudentReport}
          >
            Export Report
          </Button> */}
        </TopHeaderActions>
      </ProjectTopHeaderCard>

      {/* 4 Top Overview Metrics */}
      <OverviewStatsGrid>
        <OverviewCard
          $clickable
          onClick={() =>
            navigate(ROUTES.PROJECT_SESSIONS.replace(':projectId', projectId as string))
          }
          title="Click to view Project Sessions"
        >
          <OverviewCardLabel>Counsellors</OverviewCardLabel>
          <OverviewCardValue>{project?.counselorCount ?? 0}</OverviewCardValue>
        </OverviewCard>

        <OverviewCard>
          <OverviewCardLabel>Total Students</OverviewCardLabel>
          <OverviewCardValue>{project?.studentCount ?? students.length}</OverviewCardValue>
        </OverviewCard>

        <OverviewCard>
          <OverviewCardLabel>Total Days</OverviewCardLabel>
          <OverviewCardValue>{projectTotalDays ?? '—'}</OverviewCardValue>
        </OverviewCard>

        <OverviewCard>
          <OverviewCardLabel>Remaining Days</OverviewCardLabel>
          <OverviewCardValue>{projectRemainingDays ?? '—'}</OverviewCardValue>
        </OverviewCard>
      </OverviewStatsGrid>

      {/* Students Data Table Section */}
      <Card padding="lg">
        <FilterBar>
          <FiltersLeft>
            <SearchWrapper>
              <Input
                placeholder="Search student, ID, stage or counselor..."
                leftIcon={<RiSearchLine size={16} />}
                value={searchQuery}
                onChange={e => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
              />
            </SearchWrapper>

            <div style={{ width: '260px' }}>
              <Select
                value={stageFilter}
                onChange={e => {
                  setStageFilter(e.target.value);
                  setPage(1);
                }}
                options={PROJECT_STAGES_OPTIONS}
              />
            </div>
          </FiltersLeft>

          <FiltersRight>
            <FlagFilterButton
              type="button"
              $active={isFlagFilterActive}
              onClick={() => {
                setIsFlagFilterActive(prev => !prev);
                setPage(1);
              }}
              aria-label="Filter by Overdue Flag"
            >
              <RiFlag2Fill size={16} />
              <span>
                {isFlagFilterActive ? 'Showing Flagged' : `Flagged (${totalFlaggedCount})`}
              </span>
            </FlagFilterButton>

            <Button
              variant="secondary"
              leftIcon={<RiUploadCloud2Line size={16} />}
              onClick={() => setIsBulkUploadOpen(true)}
            >
              Bulk Upload
            </Button>

            <Button leftIcon={<RiUserAddLine size={16} />} onClick={handleCreateNewStudent}>
              Add Student
            </Button>
          </FiltersRight>
        </FilterBar>

        <Table
          columns={columns}
          data={filteredStudents.slice((page - 1) * limit, page * limit)}
          isLoading={isLoading}
          keyExtractor={row => row.id}
          emptyMessage="No project students found matching filters."
          pagination={{
            page,
            limit,
            total: filteredStudents.length,
            totalPages: Math.ceil(filteredStudents.length / limit) || 1,
            onPageChange: setPage,
          }}
        />
      </Card>

      {/* Student Follow-up Details & WhatsApp Modal */}
      <StudentFollowUpModal
        isOpen={Boolean(viewingStudent)}
        onClose={() => setViewingStudent(null)}
        student={viewingStudent}
        onSave={updated => updateMutation.mutate(updated)}
        onRetest={studentToRetest => retestMutation.mutate(studentToRetest)}
        onDiscontinue={studentToDiscontinue => discontinueMutation.mutate(studentToDiscontinue)}
        isRetesting={retestMutation.isPending}
        isDiscontinuing={discontinueMutation.isPending}
      />

      {/* Edit Student Modal */}
      <EditStudentModal
        isOpen={Boolean(editingStudent) || isAddStudentModalOpen}
        onClose={() => {
          setEditingStudent(null);
          setIsAddStudentModalOpen(false);
        }}
        student={editingStudent}
        onSave={updated => updateMutation.mutate(updated)}
        isSaving={updateMutation.isPending}
      />

      {/* Bulk Upload Students Modal */}
      <BulkUploadStudentsModal
        isOpen={isBulkUploadOpen}
        onClose={() => setIsBulkUploadOpen(false)}
        projectId={projectId as string}
      />

      {/* Edit / Extend Project Modal */}
      {project && (
        <EditProjectModal
          isOpen={isEditModalOpen}
          project={project}
          onClose={() => setIsEditModalOpen(false)}
        />
      )}

      {/* Delete Project Confirmation Modal */}
      <AlertModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleConfirmDelete}
        title="Delete Project"
        description={`Are you sure you want to delete "${project?.name ?? ''}"? This action cannot be undone.`}
        variant="danger"
        confirmText="Delete Project"
        cancelText="Cancel"
      />

      {/* Close Project Confirmation Modal */}
      <AlertModal
        isOpen={isCloseModalOpen}
        onClose={() => setIsCloseModalOpen(false)}
        onConfirm={handleConfirmClose}
        title="Close Project"
        description={`Are you sure you want to close "${project?.name ?? ''}"? This will mark the project status as completed.`}
        variant="warning"
        confirmText="Close Project"
        cancelText="Cancel"
      />
    </DashboardContainer>
  );
};

export default ProjectDashboardPage;
