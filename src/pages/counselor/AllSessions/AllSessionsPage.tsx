import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import dayjs from 'dayjs';
import {
  RiVideoChatLine,
  RiUser3Line,
  RiTimeLine,
  RiCheckDoubleLine,
  RiArrowUpLine,
  RiArrowDownLine,
  RiArrowDownSLine,
  RiCalendarCheckLine,
  RiCalendarEventLine,
} from 'react-icons/ri';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { PageHeader } from '@/components/PageHeader';
import { Table, Column } from '@/components/Table';
import { Tooltip } from '@/components/Tooltip';
import { DatePicker } from '@/components/DatePicker';
import { useCurrentCounselor, useToast } from '@/hooks';
import {
  counselorSessionsService,
  CounselorSessionRow,
  CounselorProjectSummary,
} from '@/services/counselorSessions.service';
import { isWithinJoinWindow, hasJoinWindowClosed, sessionsService } from '@/services/sessions.service';
import { getApiErrorMessage } from '@/utils';
import { Tabs } from '@/components/Tabs';
import { UpdateAvailabilityModal } from './UpdateAvailabilityModal';
import { SessionStatusTab } from './SessionStatusTab';
import { AssignStudentModal } from '@/pages/projects/ProjectSessionsPage/AssignStudentModal';
import { useAuthStore } from '@/store/auth.store';
import { projectService } from '@/services/project.service';
import { CounselorSession } from '@/types/project.types';
import { ROUTES } from '@/constants';
import {
  Container,
  InstitutionSelectorCard,
  InstitutionTriggerButton,
  InstitutionInfoBox,
  InstitutionTitleRow,
  InstitutionName,
  CodeBadge,
  StatusPill,
  LocationText,
  InstitutionDropdownMenu,
  DropdownItem,
  SummaryCardsGrid,
  MetricCard,
  MetricCardHeader,
  MetricCardBody,
  TableFilterToolbar,
  DateFilterWrapper,
  ClearDateButton,
  TimeContainer,
  TimeText,
  DateText,
  SessionBadge,
  SessionStatusIndicator,
  StudentCellWrapper,
  StudentGradeText,
  SortHeaderButton,
} from './AllSessionsPage.styles';

export const AllSessionsPage: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const queryClient = useQueryClient();
  const { data: me, isLoading: isMeLoading } = useCurrentCounselor();

  const { data: board, isLoading: isBoardLoading } = useQuery({
    queryKey: ['counselor-sessions-board', me?.id],
    queryFn: () => counselorSessionsService.getBoard(me!.id, me!.projects),
    enabled: !!me?.id,
    staleTime: 30_000,
  });
  const boardRows = board?.rows;
  const projectSummaries = board?.projectSummaries ?? [];

  // POST /sessions/{id}/join — this click is the actual signal the backend uses to know
  // the counsellor showed up (counsellorJoinedAt); opening the meet link on its own,
  // without this call, would never clear a no-show.
  const joinMutation = useMutation({
    mutationFn: (sessionId: string) => sessionsService.join(sessionId, 'COUNSELLOR'),
    onSuccess: ({ meetingLink }) => {
      queryClient.invalidateQueries({ queryKey: ['counselor-sessions-board', me?.id] });
      if (meetingLink) {
        window.open(meetingLink, '_blank');
      } else {
        toast.warning('No Meeting Link Yet', 'Add a meeting link before joining this session.');
      }
    },
    onError: (err: unknown) => {
      toast.error('Cannot Join Yet', getApiErrorMessage(err, 'Unable to join this session right now.'));
    },
  });

  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [params, setParams] = useSearchParams();
  const counselorName = useAuthStore(s => s.user?.name) || 'Counsellor';
  // UI-only (not yet bound to the backend): slots added via "Update My Availability" are
  // layered over the real board rows locally.
  const [localSlots, setLocalSlots] = useState<CounselorSessionRow[]>([]);
  const [assigning, setAssigning] = useState<CounselorSessionRow | null>(null);
  const [dateFilter, setDateFilter] = useState<string>('');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  type TabId = 'sessions' | 'status' | 'upcoming';
  const tabParam = params.get('tab');
  const activeTab: TabId =
    tabParam === 'status' || tabParam === 'upcoming' ? tabParam : 'sessions';
  const setActiveTab = (tab: TabId) => setParams({ tab }, { replace: true });
  const [isAvailabilityOpen, setIsAvailabilityOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (projectSummaries.length > 0 && !projectSummaries.some(p => p.projectId === selectedProjectId)) {
      setSelectedProjectId(projectSummaries[0].projectId);
    }
  }, [projectSummaries, selectedProjectId]);

  const sessions: CounselorSessionRow[] = useMemo(
    () =>
      [...(boardRows ?? []), ...localSlots],
    [boardRows, localSlots]
  );

  const selectedProject: CounselorProjectSummary | undefined = projectSummaries.find(
    p => p.projectId === selectedProjectId
  );

  // Close dropdown on outside click
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const sortedAndFilteredSessions = useMemo(() => {
    return [...sessions]
      .filter(s => {
        if (selectedProjectId && s.projectId !== selectedProjectId) return false;
        if (!dateFilter) return true;
        const sessionDate = dayjs(s.dateTime).format('YYYY-MM-DD');
        return sessionDate === dateFilter;
      })
      .sort((a, b) => {
        const timeA = new Date(a.dateTime).getTime();
        const timeB = new Date(b.dateTime).getTime();
        return sortOrder === 'asc' ? timeA - timeB : timeB - timeA;
      });
  }, [sessions, selectedProjectId, dateFilter, sortOrder]);

  // Upcoming tab: booked sessions that haven't finished yet (join window lasts 6h after start).
  const upcomingSessions = useMemo(() => {
    const cutoff = Date.now() - 6 * 60 * 60 * 1000;
    return sessions
      .filter(s => s.isBooked && new Date(s.dateTime).getTime() >= cutoff)
      .sort((a, b) => {
        const timeA = new Date(a.dateTime).getTime();
        const timeB = new Date(b.dateTime).getTime();
        return sortOrder === 'asc' ? timeA - timeB : timeB - timeA;
      });
  }, [sessions, sortOrder]);

  // Uploaded availability → new open (NB) slots in the Sessions table.
  const handleAvailabilitySaved = (
    slots: { date: string; startTime: string; endTime: string }[]
  ) => {
    const created: CounselorSessionRow[] = slots.map((slot, i) => {
      const parsed = dayjs(`${slot.date} ${slot.startTime}`);
      const start = parsed.isValid() ? parsed : dayjs().add(1, 'day');
      return {
        id: `slot-${Date.now()}-${i}`,
        institutionName: selectedProject?.instituteName || selectedProject?.name || '',
        projectId: selectedProjectId ?? undefined,
        projectName: selectedProject?.name,
        sessionTitle: 'Open slot',
        scheduledDate: start.format('YYYY-MM-DD'),
        startTime: slot.startTime,
        endTime: slot.endTime,
        dateTime: start.toISOString(),
        timeSlot: `${slot.startTime} - ${slot.endTime}`,
        isBooked: false,
        isCompleted: false,
        counsellorJoinedAt: null,
        counsellorNoShow: false,
      };
    });
    setLocalSlots(prev => [...prev, ...created]);
  };

  // POST /sessions — book the chosen student into this slot's time with this counsellor.
  const assignMutation = useMutation({
    mutationFn: (input: { row: CounselorSessionRow; studentId: string; sessionType: 'S1' | 'S2' }) =>
      projectService.assignStudentToSlot({
        studentId: input.studentId,
        counsellorId: me!.id,
        sessionType: input.sessionType,
        date: input.row.scheduledDate,
        startTime: input.row.startTime,
        endTime: input.row.endTime,
      }),
    onSuccess: (_data, { row }) => {
      setLocalSlots(prev => prev.filter(s => s.id !== row.id));
      queryClient.invalidateQueries({ queryKey: ['counselor-sessions-board', me?.id] });
      toast.success('Student Assigned', `Student assigned to the slot on ${dayjs(row.dateTime).format('DD MMM YYYY')}.`);
      setAssigning(null);
    },
    onError: (err: unknown) => {
      toast.error('Assign Failed', getApiErrorMessage(err, 'Unable to assign the student to this slot.'));
    },
  });

  const handleToggleDateSort = () => {
    setSortOrder(prev => (prev === 'asc' ? 'desc' : 'asc'));
  };

  // Join opens 10 minutes before the session's start time and stays open until its end
  // time — including after the counsellor has joined, so they can rejoin if their
  // connection drops (see sessions.service's isWithinJoinWindow/hasJoinWindowClosed for
  // the shared rule).
  const checkCanJoin = (row: CounselorSessionRow): boolean => isWithinJoinWindow(row);

  const handleOpenStudentChart = (session: CounselorSessionRow) => {
    navigate(ROUTES.COUNSELOR_STUDENT_CHART.replace(':sessionId', session.id));
  };

  const columns: Column<CounselorSessionRow>[] = useMemo(
    () => [
      {
        key: 'studentName',
        header: 'Student Name',
        accessor: 'studentName',
        cell: (row: CounselorSessionRow) => (
          <StudentCellWrapper>
            {row.isBooked && row.studentName ? (
              <Tooltip content="Click to open Counsellor Form Chart & add session notes">
                <Button
                  size="sm"
                  variant="secondary"
                  leftIcon={<RiUser3Line size={16} />}
                  onClick={() => handleOpenStudentChart(row)}
                >
                  {row.studentName}
                </Button>
              </Tooltip>
            ) : (
              <span
                style={{
                  fontStyle: 'italic',
                  color: '#94A3B8',
                  fontWeight: 600,
                  fontSize: '0.85rem',
                  padding: '4px 0',
                }}
              >
                Unbooked Slot
              </span>
            )}
            <StudentGradeText>
              {row.institutionName}
              {row.studentGrade ? ` • ${row.studentGrade}` : ''}
            </StudentGradeText>
          </StudentCellWrapper>
        ),
      },
      {
        key: 'date',
        header: (
          <SortHeaderButton type="button" onClick={handleToggleDateSort}>
            Date
            {sortOrder === 'asc' ? <RiArrowUpLine size={14} /> : <RiArrowDownLine size={14} />}
          </SortHeaderButton>
        ),
        accessor: 'dateTime',
        sortable: true,
        cell: (row: CounselorSessionRow) => (
          <DateText>{dayjs(row.dateTime).format('DD MMM YYYY')}</DateText>
        ),
      },
      {
        key: 'time',
        header: 'Time',
        cell: (row: CounselorSessionRow) => {
          const canJoin = row.isBooked ? checkCanJoin(row) : false;
          const alreadyJoined = row.isBooked && !!row.counsellorJoinedAt;
          // "Join window closed" is a no-show remark — don't show it once the counsellor
          // has actually joined, or it reads as if they missed a session they attended.
          const missedJoin =
            row.isBooked && !row.isCompleted && !canJoin && !alreadyJoined && hasJoinWindowClosed(row);
          return (
            <TimeContainer>
              <TimeText>{row.timeSlot || dayjs(row.dateTime).format('HH:mm')}</TimeText>
              {row.isBooked ? (
                <SessionStatusIndicator $canJoin={canJoin || alreadyJoined} $missed={missedJoin}>
                  {alreadyJoined ? (
                    <>
                      <RiCheckDoubleLine size={14} /> Joined
                    </>
                  ) : canJoin ? (
                    <>
                      <RiCheckDoubleLine size={14} /> Ready to Join
                    </>
                  ) : missedJoin ? (
                    <>
                      <RiTimeLine size={14} /> Join window closed
                    </>
                  ) : (
                    <>
                      <RiTimeLine size={14} /> Opens 10 mins prior
                    </>
                  )}
                </SessionStatusIndicator>
              ) : (
                <span style={{ fontSize: '11px', color: '#64748B', fontStyle: 'italic' }}>
                  Available for Booking
                </span>
              )}
            </TimeContainer>
          );
        },
      },
      {
        key: 'sessionNumber',
        header: 'Session',
        cell: (row: CounselorSessionRow) =>
          row.sessionNumber ? (
            <SessionBadge $session={row.sessionNumber}>{row.sessionNumber}</SessionBadge>
          ) : (
            <span style={{ color: '#94A3B8' }}>—</span>
          ),
      },
      {
        key: 'actions',
        header: 'Action',
        cell: (row: CounselorSessionRow) => {
          if (!row.isBooked) {
            return (
              <Tooltip content="Assign Student to Slot">
                <Button
                  size="sm"
                  variant="secondary"
                  aria-label="Assign Student to Slot"
                  onClick={() => setAssigning(row)}
                >
                  <RiCalendarEventLine size={16} />
                </Button>
              </Tooltip>
            );
          }

          const canJoin = checkCanJoin(row);

          if (canJoin) {
            return (
              <Button
                size="sm"
                variant="primary"
                leftIcon={<RiVideoChatLine size={16} />}
                isLoading={joinMutation.isPending && joinMutation.variables === row.id}
                onClick={() => joinMutation.mutate(row.id)}
              >
                {row.counsellorJoinedAt ? 'Rejoin Session' : 'Join Session'}
              </Button>
            );
          }

          const joinWindowClosed = hasJoinWindowClosed(row);

          return (
            <Tooltip
              content={
                joinWindowClosed
                  ? row.counsellorJoinedAt
                    ? 'This session has ended'
                    : 'This session has ended — it is now marked as a no-show'
                  : 'Join button enables 10 minutes before session start time'
              }
            >
              <Button
                size="sm"
                variant="secondary"
                disabled
                leftIcon={<RiVideoChatLine size={16} />}
              >
                Join Session
              </Button>
            </Tooltip>
          );
        },
      },
    ],
    [sortOrder]
  );

  return (
    <Container>
      <PageHeader title="Manage Sessions" />

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: '16px',
          flexWrap: 'wrap',
        }}
      >
        {/* Top Institution Selector */}
        {selectedProject && (
        <InstitutionSelectorCard ref={dropdownRef}>
          <InstitutionTriggerButton
            type="button"
            onClick={() => setIsDropdownOpen(prev => !prev)}
            aria-expanded={isDropdownOpen}
          >
            <InstitutionInfoBox>
              <InstitutionTitleRow>
                <InstitutionName>{selectedProject.instituteName || selectedProject.name}</InstitutionName>
                {selectedProject.code && <CodeBadge>{selectedProject.code}</CodeBadge>}
                <StatusPill>{selectedProject.status === 'ACTIVE' ? 'Ongoing' : 'Closed'}</StatusPill>
              </InstitutionTitleRow>
              <LocationText>{selectedProject.instituteAddress || selectedProject.name}</LocationText>
            </InstitutionInfoBox>
            <RiArrowDownSLine size={20} style={{ color: '#64748B' }} />
          </InstitutionTriggerButton>

          {isDropdownOpen && (
            <InstitutionDropdownMenu>
              {projectSummaries.map(project => (
                <DropdownItem
                  key={project.projectId}
                  type="button"
                  $isSelected={project.projectId === selectedProjectId}
                  onClick={() => {
                    setSelectedProjectId(project.projectId);
                    setIsDropdownOpen(false);
                  }}
                >
                  <InstitutionTitleRow>
                    <InstitutionName>{project.instituteName || project.name}</InstitutionName>
                    {project.code && <CodeBadge>{project.code}</CodeBadge>}
                  </InstitutionTitleRow>
                  <LocationText>{project.instituteAddress || project.name}</LocationText>
                </DropdownItem>
              ))}
            </InstitutionDropdownMenu>
          )}
        </InstitutionSelectorCard>
        )}

        <Button
          leftIcon={<RiCalendarCheckLine size={16} />}
          onClick={() => setIsAvailabilityOpen(true)}
        >
          Update My Availability
        </Button>
      </div>

      {/* 3 Summary Metric Cards */}
      {selectedProject && (
        <SummaryCardsGrid>
          <MetricCard>
            <MetricCardHeader>Total Allotted</MetricCardHeader>
            <MetricCardBody>{selectedProject.totalAllotted}</MetricCardBody>
          </MetricCard>

          <MetricCard>
            <MetricCardHeader>Open Slots</MetricCardHeader>
            <MetricCardBody>{selectedProject.openSlots}</MetricCardBody>
          </MetricCard>

          <MetricCard>
            <MetricCardHeader>Booked Slots</MetricCardHeader>
            <MetricCardBody>{selectedProject.bookedSlots}</MetricCardBody>
          </MetricCard>
        </SummaryCardsGrid>
      )}

      {/* Table Card */}
      <Card>
        <div style={{ marginBottom: '16px' }}>
          <Tabs
            tabs={[
              { id: 'sessions', label: 'Sessions' },
              { id: 'status', label: 'Session Status' },
              { id: 'upcoming', label: 'Upcoming Sessions' },
            ]}
            activeTab={activeTab}
            onChange={setActiveTab}
            layoutId="counselorSessionsTabIndicator"
          />
        </div>

        {activeTab === 'sessions' ? (
          <>
            <TableFilterToolbar>
              <DateFilterWrapper>
                <div style={{ width: '220px' }}>
                  <DatePicker
                    selected={dateFilter ? new Date(dateFilter) : null}
                    onChange={(date: Date | null) =>
                      setDateFilter(date ? dayjs(date).format('YYYY-MM-DD') : '')
                    }
                    placeholderText="Filter by date"
                    isClearable
                  />
                </div>
                {dateFilter && (
                  <ClearDateButton type="button" onClick={() => setDateFilter('')}>
                    Clear Filter
                  </ClearDateButton>
                )}
              </DateFilterWrapper>
            </TableFilterToolbar>

            <Table
              data={sortedAndFilteredSessions}
              columns={columns}
              keyExtractor={row => row.id}
              emptyMessage={
                isMeLoading || isBoardLoading ? 'Loading sessions…' : 'No sessions found for the selected date.'
              }
            />
          </>
        ) : activeTab === 'upcoming' ? (
          <Table
            data={upcomingSessions}
            columns={columns}
            keyExtractor={row => row.id}
            emptyMessage="No upcoming sessions."
          />
        ) : (
          <SessionStatusTab projectId={selectedProjectId ?? ''} />
        )}
      </Card>

      <UpdateAvailabilityModal
        isOpen={isAvailabilityOpen}
        onClose={() => setIsAvailabilityOpen(false)}
        projectName={selectedProject?.instituteName || selectedProject?.name || ''}
        onSaved={handleAvailabilitySaved}
      />

      <AssignStudentModal
        isOpen={Boolean(assigning)}
        onClose={() => setAssigning(null)}
        session={assigning ? ({ counselorName } as CounselorSession) : null}
        slot={
          assigning
            ? {
                id: assigning.id,
                date: dayjs(assigning.dateTime).format('DD MMM YYYY'),
                time: assigning.timeSlot,
                slotDate: assigning.scheduledDate,
                startTime: assigning.startTime,
                endTime: assigning.endTime,
                isBooked: false,
              }
            : null
        }
        projectId={assigning?.projectId}
        onSave={({ studentId, sessionType }) =>
          assigning && assignMutation.mutate({ row: assigning, studentId, sessionType })
        }
        isSaving={assignMutation.isPending}
      />
    </Container>
  );
};

export default AllSessionsPage;
