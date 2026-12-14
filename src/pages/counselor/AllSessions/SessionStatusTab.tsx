import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import styled from 'styled-components';
import {
  RiSearchLine,
  RiFlag2Fill,
  RiCalendarLine,
  RiEyeLine,
  RiDownload2Line,
} from 'react-icons/ri';
import { Input } from '@/components/Input';
import { Select } from '@/components/Select';
import { Table, Column } from '@/components/Table';
import { Button } from '@/components/Button';
import { Tooltip } from '@/components';
import { projectService } from '@/services/project.service';
import { ProjectStudentDetail } from '@/types/project.types';
import { useToast } from '@/hooks';
import { formatDate, getApiErrorMessage } from '@/utils';
import { ROUTES } from '@/constants';
import { pdfDownloadService } from '@/services/pdfDownload.service';
import { PROJECT_STAGES_OPTIONS } from '@/pages/projects/ProjectStudentsPage/ProjectStudentsPage';
import { StudentFollowUpModal } from '@/pages/projects/components/StudentFollowUpModal';
import {
  FilterBar,
  FiltersLeft,
  FiltersRight,
  SearchWrapper,
  StudentNameButton,
  StageCellWrapper,
  CounselorWrapper,
  CounselorIdBadge,
  GradeBadge,
  DateCellWrapper,
  FlagIconWrapper,
  FlagFilterButton,
} from '@/pages/projects/ProjectStudentsPage/ProjectStudentsPage.styles';

// Counsellor's "Session status" tab: the selected project's students (same real data and
// table as the admin Project Students page), with the same chart view/download actions.

const ChartActionsWrapper = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: nowrap;
  white-space: nowrap;
`;

// Chart actions unlock once the student has booked a session.
const CHART_UNLOCK_STAGES = new Set([
  'Session Booked',
  'Session 1 Completed',
  'Session 2 Completed',
  'Feedback — Student',
  'Feedback — Parent',
  'Report Downloaded',
]);

interface SessionStatusTabProps {
  projectId: string;
}

export const SessionStatusTab: React.FC<SessionStatusTabProps> = ({ projectId }) => {
  const toast = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [pdfDownload, setPdfDownload] = useState<{ studentId: string; kind: 'chart' | 'compass' } | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [stageFilter, setStageFilter] = useState('all');
  const [isFlagFilterActive, setIsFlagFilterActive] = useState(false);
  const [page, setPage] = useState(1);
  const [viewingStudent, setViewingStudent] = useState<ProjectStudentDetail | null>(null);
  const limit = 10;

  const { data: students = [], isLoading } = useQuery({
    queryKey: ['projectStudents', projectId],
    queryFn: () => projectService.getProjectStudents(projectId),
    enabled: !!projectId,
  });

  // "Retest" deletes the student; an admin then adds them again to restart the process.
  const retestMutation = useMutation({
    mutationFn: (student: ProjectStudentDetail) => projectService.deleteProjectStudent(student.id),
    onSuccess: (_result, student) => {
      queryClient.invalidateQueries({ queryKey: ['projectStudents', projectId] });
      toast.success(
        'Student Removed for Retest',
        `${student.name}'s details were deleted. Ask your admin to add them again to restart the process.`
      );
      setViewingStudent(null);
    },
    onError: err => {
      toast.error('Retest Failed', getApiErrorMessage(err, 'Could not delete student for retest.'));
    },
  });

  const totalFlaggedCount = students.filter(s => s.isFlagged).length;

  const filteredStudents = students.filter(std => {
    if (isFlagFilterActive && !std.isFlagged) return false;
    if (stageFilter !== 'all' && std.stage !== stageFilter) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        std.name.toLowerCase().includes(q) ||
        (std.studentId?.toLowerCase().includes(q) ?? false) ||
        (std.grade?.toLowerCase().includes(q) ?? false) ||
        (std.stage?.toLowerCase().includes(q) ?? false) ||
        (std.counselorName?.toLowerCase().includes(q) ?? false)
      );
    }
    return true;
  });

  const handleDownloadPdf = async (student: ProjectStudentDetail, kind: 'chart' | 'compass') => {
    setPdfDownload({ studentId: student.id, kind });
    try {
      if (kind === 'chart') {
        await pdfDownloadService.downloadCounsellorChart(student.id);
      } else {
        await pdfDownloadService.downloadCompassReport(student.id);
      }
    } catch (err) {
      toast.error(
        'Download Failed',
        getApiErrorMessage(
          err,
          kind === 'chart'
            ? 'Could not generate the Counsellor Chart PDF.'
            : 'Could not generate the kREATE Compass report PDF.'
        )
      );
    } finally {
      setPdfDownload(null);
    }
  };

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
      key: 'grade',
      header: 'Grade / Class',
      width: '130px',
      render: row => <GradeBadge>{row.grade}</GradeBadge>,
    },
    {
      key: 'counselor',
      header: 'Counselor',
      width: '230px',
      render: row => (
        <CounselorWrapper>
          <CounselorIdBadge>{row.counselorId || 'COU-01'}</CounselorIdBadge>
          <span>{row.counselorName || row.session1?.counselorName || 'Dr. Rajeshwari Menon'}</span>
        </CounselorWrapper>
      ),
    },
    {
      key: 'stage',
      header: 'Current Stage',
      width: '200px',
      render: row => (
        <StageCellWrapper>
          <span>{row.stage || 'Login Activated'}</span>
        </StageCellWrapper>
      ),
    },
    {
      key: 'stageCompletedDate',
      header: 'Stage Date',
      width: '160px',
      render: row => {
        const rawDate = row.stageCompletedDate || row.session1?.date;
        return (
          <DateCellWrapper>
            <RiCalendarLine size={14} style={{ color: '#6B7280', flexShrink: 0 }} />
            <span>{rawDate ? formatDate(rawDate) : '—'}</span>
            {row.isFlagged && (
              <Tooltip
                content={
                  row.flagReason === 'MISSED_SESSION'
                    ? 'Flagged: missed session — needs follow-up'
                    : row.daysInStage
                      ? `Stage inactive for ${row.daysInStage} days (> 2 days threshold) — follow up required`
                      : 'Flagged: idle too long — needs follow-up'
                }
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
    {
      key: 'counsellorChart',
      header: '',
      width: '440px',
      render: row => {
        if (!CHART_UNLOCK_STAGES.has(row.stage || '')) return null;
        const chartPath = ROUTES.STUDENT_CHART_BY_STUDENT.replace(':studentId', row.id);
        const isDownloading = (kind: 'chart' | 'compass') =>
          pdfDownload?.studentId === row.id && pdfDownload.kind === kind;
        return (
          <ChartActionsWrapper>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<RiEyeLine size={14} />}
              onClick={() => navigate(`${chartPath}?readOnly=1`)}
            >
              View Chart
            </Button>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<RiDownload2Line size={14} />}
              onClick={() => handleDownloadPdf(row, 'chart')}
              isLoading={isDownloading('chart')}
              disabled={!!pdfDownload}
            >
              Download Chart
            </Button>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<RiDownload2Line size={14} />}
              onClick={() => handleDownloadPdf(row, 'compass')}
              isLoading={isDownloading('compass')}
              disabled={!!pdfDownload}
            >
              Download Compass
            </Button>
          </ChartActionsWrapper>
        );
      },
    },
  ];

  return (
    <>
      <FilterBar style={{ marginBottom: '24px' }}>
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
            <span>{isFlagFilterActive ? 'Showing Flagged' : `Flagged (${totalFlaggedCount})`}</span>
          </FlagFilterButton>
        </FiltersRight>
      </FilterBar>

      <Table
        columns={columns}
        data={filteredStudents.slice((page - 1) * limit, page * limit)}
        isLoading={isLoading}
        keyExtractor={row => row.id}
        emptyMessage="No students found matching filters."
        pagination={{
          page,
          limit,
          total: filteredStudents.length,
          totalPages: Math.ceil(filteredStudents.length / limit) || 1,
          onPageChange: setPage,
        }}
      />

      <StudentFollowUpModal
        isOpen={Boolean(viewingStudent)}
        onClose={() => setViewingStudent(null)}
        student={viewingStudent}
        onRetest={student => retestMutation.mutate(student)}
        isRetesting={retestMutation.isPending}
        onDiscontinue={() => {
          toast.success('Student Discontinued', 'Student discontinued (mockup).');
          setViewingStudent(null);
        }}
        onSave={() => {
          // The follow-up itself was already recorded by the modal (POST /students/{id}/follow-up);
          // refetch so the backend-computed 🚩 flag clears in this list.
          queryClient.invalidateQueries({ queryKey: ['projectStudents', projectId] });
          setViewingStudent(null);
        }}
      />
    </>
  );
};

export default SessionStatusTab;
