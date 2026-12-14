import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import {
  RiCalendarEventLine,
  RiCompass3Line,
  RiBuilding4Line,
  RiGraduationCapLine,
  RiVideoChatLine,
  RiUser3Line,
  RiPlayCircleLine,
  RiCheckLine,
  RiRouteLine,
  RiFileTextLine,
  RiPrinterLine,
  RiNotification3Line,
  RiCalendarLine,
  RiCloseCircleLine,
  RiRefreshLine,
  RiFileCopyLine,
  RiEyeLine,
} from 'react-icons/ri';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/Button';
import { Badge } from '@/components/Badge';
import { AlertModal } from '@/components/AlertModal';
import { Tooltip } from '@/components/Tooltip';
import { useAuthStore } from '@/store';
import { ROUTES } from '@/constants';
import { useToast, useCurrentStudent, useNow } from '@/hooks';
import { studentService, deriveStudentProgress } from '@/services/student.service';
import { reportsService } from '@/services/reports.service';
import {
  sessionsService,
  Session,
  isWithinJoinWindow,
  isWithinRescheduleLockout,
  isSessionLive,
  hasSessionEnded,
  hasJoinWindowClosed,
} from '@/services/sessions.service';
import { getApiErrorMessage } from '@/utils';
import { StudentProfileFormModal } from './components/StudentProfileFormModal';
import { CompassOverview } from './components/CompassOverview';
import {
  PortalContainer,
  WelcomeBanner,
  BannerText,
  BannerTitle,
  BannerSubtitle,
  BadgePill,
  TimelineWidgetCard,
  TimelineWidgetHeader,
  TimelineTitleGroup,
  TimelineTitle,
  TimelineSubtitle,
  TimelineList,
  TimelineItem,
  NodeColumn,
  NodeDot,
  LineStem,
  ItemContent,
  ItemTextGroup,
  ItemTitle,
  ItemSubtext,
  AttachedStatusBadge,
  IconBox,
  TestWidgetCard,
  TestWidgetContent,
  TestWidgetInfo,
  TestWidgetTitle,
  TestWidgetDesc,
  SessionCardWrapper,
  SessionCardHeader,
  SessionCardTitle,
  SessionJoinButton,
  SessionDateTimeRow,
  SessionActionLinksRow,
  SessionActionLink,
  SessionLinkDivider,
} from './StudentPortalPage.styles';

const formatTime = (t: string): string => dayjs(`2000-01-01T${t}`).format('HH:mm');
const formatSlotRange = (s?: Session): string =>
  s ? `${dayjs(s.scheduledDate).format('MMM D, YYYY')} • ${formatTime(s.startTime)} - ${formatTime(s.endTime)}` : '';

export const StudentPortalPage: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const user = useAuthStore(state => state.user);
  const queryClient = useQueryClient();
  // Re-render on a timer so the Join button appears at T-10min and drops off at the end time.
  useNow();

  // Real student record (Student id, cohort, workflow stage) + per-form submission flags.
  const { data: me } = useCurrentStudent();
  const { data: formsStatus } = useQuery({
    queryKey: ['student-forms-status', me?.id],
    queryFn: () => studentService.getFormsStatus(me!.id),
    enabled: !!me?.id,
    staleTime: 60_000,
  });
  const { data: sessions } = useQuery({
    queryKey: ['student-sessions', me?.id],
    queryFn: () => sessionsService.getStudentSessions(me!.id),
    enabled: !!me?.id,
    staleTime: 30_000,
  });

  // Same query key as CompassOverview, so the two share one request. /summary (not
  // /assessment) — fetching the full report as a student closes their case.
  const { data: reportSummary } = useQuery({
    queryKey: ['student-report-summary', me?.id],
    queryFn: () => reportsService.getStudentSummary(me!.id),
    enabled: !!me?.id,
    staleTime: 60_000,
  });

  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  // Cancel Session AlertModal State
  const [cancelModalSessionNum, setCancelModalSessionNum] = useState<number | null>(null);

  // The step tracker is driven entirely by real backend state now — workflowStatus (via
  // deriveStudentProgress), per-form submission flags, and the student's actual sessions.
  const wf = me ? deriveStudentProgress(me.workflowStatus) : null;
  const session1 = sessions?.find(s => s.sessionNumber === 'SESSION_1' && s.status !== 'CANCELLED');
  const session2 = sessions?.find(s => s.sessionNumber === 'SESSION_2' && s.status !== 'CANCELLED');
  const assignedCounsellor = session1?.counsellor ?? session2?.counsellor;

  const isProfileCompleted = wf?.profileCompleted ?? false;
  const isPreCounsellingSubmitted = formsStatus?.preCounsellingStudent ?? wf?.preCounsellingSubmitted ?? false;
  const isParentFormSubmitted = formsStatus?.preCounsellingParent ?? false;
  const isAssessmentSubmitted = wf?.assessmentSubmitted ?? false;
  // workflowStatus only moves forward (see deriveStudentProgress's cumulative `reached`
  // check) — cancelling via restart doesn't roll it back off SESSION_SCHEDULED, so
  // `wf.booked` alone would stay true forever after a student's first booking. Require an
  // actual active (non-cancelled) session pair too, so cancelling for real re-opens booking.
  // Sessions can also be booked by an admin (POST /sessions), and the backend only advances
  // workflowStatus to SESSION_SCHEDULED then if the student already meets its prerequisite —
  // otherwise it skips the advance, leaving wf.booked false even though real sessions exist
  // (which locked the student's Join button). So the actual active sessions are the source
  // of truth here, not the workflow stage.
  const isBooked = !!session1 && !!session2;
  // A session is treated as "done" only the moment the student has actually joined it
  // (studentJoinedAt, set by POST /sessions/{id}/join) — no separate staff "mark
  // complete" action exists or is expected. Deliberately NOT falling back to
  // wf.session1Completed/session2Completed: that workflowStatus flag advances once the
  // counsellor files the session's feedback report, which can happen even when the
  // student never joined (a missed session) — falling back to it would wrongly show
  // "Completed" for a session the student didn't attend.
  const isSession1Completed = !!session1?.studentJoinedAt;
  const isSession2Completed = !!session2?.studentJoinedAt;
  const isStudentFeedbackSubmitted = formsStatus?.feedbackStudent ?? false;
  const isParentFeedbackSubmitted = formsStatus?.feedbackParent ?? false;

  const s1SlotStr = formatSlotRange(session1);
  const s2SlotStr = formatSlotRange(session2);

  const refreshSessions = () => {
    queryClient.invalidateQueries({ queryKey: ['student-sessions', me?.id] });
    queryClient.invalidateQueries({ queryKey: ['student-me'] });
  };

  // POST /sessions/{id}/join — "Join Now". Records the join and hands back the
  // counsellor's meeting link; marking a session complete is a counsellor/staff action.
  const joinMutation = useMutation({
    mutationFn: (session: Session) => sessionsService.join(session.id, 'STUDENT'),
    onSuccess: ({ meetingLink }, session) => {
      refreshSessions();
      if (meetingLink) {
        window.open(meetingLink, '_blank');
        toast.success(
          `Joining Video Session ${session.sessionNumber === 'SESSION_1' ? '1' : '2'}`,
          `Connecting to your video counselling room with ${session.counsellor.user.firstName} ${session.counsellor.user.lastName}...`
        );
      } else {
        toast.warning(
          'No Meeting Link Yet',
          'Your counsellor hasn’t set up their meeting link yet — please contact them directly.'
        );
      }
    },
    onError: (err: unknown) => {
      toast.error('Cannot Join Yet', getApiErrorMessage(err, 'Unable to join this session right now.'));
    },
  });

  const handleStartSession = (sessionNum: number) => {
    const session = sessionNum === 1 ? session1 : session2;
    if (!session) return;
    joinMutation.mutate(session);
  };

  const handleBookWorkflow = () => {
    navigate(ROUTES.BOOK_SESSIONS);
  };

  const handleCopyParentLink = () => {
    const parentLink = `${window.location.origin}${ROUTES.PARENT_PRE_COUNSELLING_FORM}/${me?.id ?? ''}`;
    navigator.clipboard.writeText(parentLink);
    toast.success(
      'Parent Form Link Copied!',
      'Pre-Counselling Form Parent link copied to clipboard.'
    );
  };

  const handleCopyParentFeedbackLink = () => {
    // The parent form has no login, so it can't look up the student/counsellor names
    // itself (there's no public GET /students/{id}). Carry the real names we already
    // have here as query params instead of showing placeholder text on that page.
    const studentName = me ? `${me.name}${me.studentCode ? ` (${me.studentCode})` : ''}` : '';
    const counsellorName = assignedCounsellor
      ? `${assignedCounsellor.user.firstName} ${assignedCounsellor.user.lastName}`
      : '';
    const params = new URLSearchParams();
    if (studentName) params.set('student', studentName);
    if (counsellorName) params.set('counsellor', counsellorName);
    const query = params.toString();
    const parentFeedbackLink = `${window.location.origin}${ROUTES.PARENT_FEEDBACK_FORM}/${me?.id ?? ''}${query ? `?${query}` : ''}`;
    navigator.clipboard.writeText(parentFeedbackLink);
    toast.success('Parent Feedback Link Copied!', 'Parent Feedback Form link copied to clipboard.');
  };

  // Build the 8 primary student timeline steps
  const getTimelineSteps = () => {
    // 1. Student Profile Form
    const s1Status: 'completed' | 'current' | 'upcoming' = isProfileCompleted
      ? 'completed'
      : 'current';

    // 2. Pre-Counselling Form Student
    const s2Status: 'completed' | 'current' | 'upcoming' = isPreCounsellingSubmitted
      ? 'completed'
      : isProfileCompleted
        ? 'current'
        : 'upcoming';

    // 3. Assessment Form
    const s3Status: 'completed' | 'current' | 'upcoming' = isAssessmentSubmitted
      ? 'completed'
      : isPreCounsellingSubmitted && isParentFormSubmitted
        ? 'current'
        : 'upcoming';

    // 4. Booking session 1 & 2
    const s4Status: 'completed' | 'current' | 'upcoming' = isBooked
      ? 'completed'
      : isAssessmentSubmitted
        ? 'current'
        : 'upcoming';

    // 5. Video session 1 (12May 5pm-6pm)
    // Session cards reflect the actual booking (self-booked or admin-booked) regardless of
    // which earlier step the student is on — the tracker does not jump ahead, but a booked
    // session is filled in and highlighted, with Join enabled only inside its join window.
    const s5Status: 'completed' | 'current' | 'upcoming' = isSession1Completed
      ? 'completed'
      : session1
        ? 'current'
        : 'upcoming';

    // 6. Video session 2 (15May 5pm-6pm)
    const s6Status: 'completed' | 'current' | 'upcoming' = isSession2Completed
      ? 'completed'
      : session2
        ? 'current'
        : 'upcoming';

    // 7. Student Feedback Form
    const s7Status: 'completed' | 'current' | 'upcoming' = isStudentFeedbackSubmitted
      ? 'completed'
      : isSession2Completed
        ? 'current'
        : 'upcoming';

    return [
      {
        id: 1,
        title: 'Profile Form',
        subtext: isProfileCompleted ? 'Completed' : 'Mandatory Step 1 — Personal & Parent Details',
        status: s1Status,
        attachedStatus: null,
        action: !isProfileCompleted ? (
          <Button
            variant="primary"
            size="sm"
            leftIcon={<RiUser3Line size={16} />}
            onClick={() => navigate(ROUTES.STUDENT_PROFILE_FORM)}
          >
            Fill Profile Form
          </Button>
        ) : null,
      },
      {
        id: 2,
        title: 'Pre-Counselling Form',
        subtext: isPreCounsellingSubmitted
          ? 'Submitted'
          : isProfileCompleted
            ? 'Step 2 — Ready to start 20-min interest assessment'
            : 'Locked — Complete Profile Form first',
        status: s2Status,
        attachedStatus: isParentFormSubmitted ? (
          <AttachedStatusBadge $variant="success">
            <RiCheckLine size={13} />
            <span>Parent Form Completed</span>
          </AttachedStatusBadge>
        ) : null,
        action: (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {isProfileCompleted && !isPreCounsellingSubmitted && (
              <Button
                variant="primary"
                size="sm"
                leftIcon={<RiPlayCircleLine size={16} />}
                onClick={() => navigate(ROUTES.PRE_COUNSELLING_FORM)}
              >
                Start Student Form
              </Button>
            )}
            {isProfileCompleted && !isParentFormSubmitted && (
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<RiFileCopyLine size={16} />}
                onClick={handleCopyParentLink}
              >
                Copy Pre-Counselling Form Parent Link
              </Button>
            )}
          </div>
        ),
      },
      {
        id: 3,
        title: 'Career Profiling',
        subtext: isAssessmentSubmitted
          ? 'Completed'
          : isPreCounsellingSubmitted && isParentFormSubmitted
            ? 'Step 3 — Psychometric abilities & career interest assessment'
            : isPreCounsellingSubmitted
              ? 'Locked — Waiting for Parent to complete Pre-Counselling Form'
              : 'Locked — Complete Pre-Counselling Form first',
        status: s3Status,
        attachedStatus:
          isPreCounsellingSubmitted && !isParentFormSubmitted && !isAssessmentSubmitted ? (
            <AttachedStatusBadge $variant="warning">
              <RiNotification3Line size={13} style={{ color: '#D97706' }} />
              <span>Waiting for Parent to fill Pre-Counselling Form</span>
            </AttachedStatusBadge>
          ) : null,
        action:
          isPreCounsellingSubmitted && isParentFormSubmitted && !isAssessmentSubmitted ? (
            <Button
              variant="primary"
              size="sm"
              leftIcon={<RiFileTextLine size={16} />}
              onClick={() => navigate(ROUTES.ASSESSMENT_FORM)}
            >
              Start Career Profiling
            </Button>
          ) : null,
      },
      {
        id: 4,
        title: 'Booking : Session 1 & 2',
        subtext: isBooked
          ? 'Sessions Scheduled'
          : isAssessmentSubmitted
            ? 'Select dates and book 1-on-1 counseling video calls'
            : 'Locked — Complete Career Profiling first',
        status: s4Status,
        attachedStatus: null,
        action:
          isAssessmentSubmitted && !isBooked ? (
            <Button
              variant="primary"
              size="sm"
              leftIcon={<RiCalendarEventLine size={16} />}
              onClick={handleBookWorkflow}
            >
              Book Sessions 1 & 2
            </Button>
          ) : null,
      },
      {
        // Rendered via the SessionCardWrapper layout below, not this generic timeline
        // row — subtext/action here are unused, kept only for the NodeDot/status column.
        id: 5,
        title: 'Video session 1',
        subtext: isSession1Completed ? 'Completed' : isBooked ? `Scheduled (${s1SlotStr})` : 'Initial Career Exploration Call',
        status: s5Status,
        attachedStatus: null,
        action: null,
      },
      {
        id: 6,
        title: 'Video session 2',
        subtext: isSession2Completed ? 'Completed' : session2 ? `Scheduled (${s2SlotStr})` : 'kREATE & Stream Review Call',
        status: s6Status,
        attachedStatus: null,
        action: null,
      },
      {
        id: 7,
        title: 'Student Feedback Form',
        subtext: isStudentFeedbackSubmitted
          ? 'Completed'
          : isSession2Completed
            ? 'Share your feedback on the counseling experience'
            : 'Locked — Complete Session 2 first',
        status: s7Status,
        attachedStatus: !isParentFeedbackSubmitted ? (
          <AttachedStatusBadge $variant="warning">
            <RiNotification3Line size={13} style={{ color: '#D97706' }} />
            <span>Waiting for Parent Feedback</span>
          </AttachedStatusBadge>
        ) : (
          <AttachedStatusBadge $variant="success">
            <RiCheckLine size={13} />
            <span>Parent Feedback Completed</span>
          </AttachedStatusBadge>
        ),
        action: (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {isSession2Completed && !isStudentFeedbackSubmitted && (
              <Button
                variant="primary"
                size="sm"
                leftIcon={<RiFileTextLine size={16} />}
                onClick={() => navigate(ROUTES.STUDENT_FEEDBACK_FORM)}
              >
                Complete Student Feedback
              </Button>
            )}
            {isSession2Completed && !isParentFeedbackSubmitted && (
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<RiFileCopyLine size={16} />}
                onClick={handleCopyParentFeedbackLink}
              >
                Copy Parent Feedback Form Link
              </Button>
            )}
          </div>
        ),
      },
    ];
  };

  const steps = getTimelineSteps();
  const completedCount = steps.filter(s => s.status === 'completed').length;
  const overallPercent = Math.round((completedCount / steps.length) * 100);

  const handleRescheduleSession = (sessionNum: number) => {
    navigate(`${ROUTES.BOOK_SESSIONS}?session=${sessionNum}`);
    toast.info(
      `Reschedule Video Session ${sessionNum}`,
      'Select a new date and time slot for your counseling video session.'
    );
  };

  // POST /sessions/students/{id}/restart — cancels both sessions together and clears
  // the way to rebook from scratch. Only available before Session 1 has started.
  const restartMutation = useMutation({
    mutationFn: () => sessionsService.restart(me!.id),
    onSuccess: () => {
      refreshSessions();
      toast.warning(
        'Sessions Cancelled',
        'Your booked sessions have been cancelled. You can book new slots anytime.'
      );
      setCancelModalSessionNum(null);
    },
    onError: (err: unknown) => {
      toast.error('Could Not Cancel', getApiErrorMessage(err, 'Unable to cancel your sessions right now.'));
      setCancelModalSessionNum(null);
    },
  });

  const handleConfirmCancelSession = () => {
    restartMutation.mutate();
  };

  return (
    <PortalContainer>
      {/* Welcome Banner */}
      <WelcomeBanner>
        <BannerText>
          <BannerTitle>Hello, {me?.name || user?.name}!</BannerTitle>
          <BannerSubtitle>
            <RiGraduationCapLine size={16} />{' '}
            {me?.division?.className
              ? `${me.division.className}${me.division.name ? ` - ${me.division.name}` : ''}${
                  me.stream && /^(11|12)/.test(me.division.className.trim()) ? ` · ${me.stream}` : ''
                }`
              : 'Grade 11 - Science'}
            {me?.project?.name && (
              <BadgePill>
                <RiBuilding4Line size={12} style={{ display: 'inline', marginRight: 4 }} />
                {me.project.name}
              </BadgePill>
            )}
          </BannerSubtitle>
        </BannerText>
      </WelcomeBanner>

      {/* kREATE Compass highlights — once Session 2 is done and the counsellor has finalized the report */}
      {isSession2Completed && reportSummary?.finalized && <CompassOverview />}

      {/* DYNAMIC VERTICAL TIMELINE PROGRESS WIDGET */}
      <TimelineWidgetCard>
        <TimelineWidgetHeader>
          <TimelineTitleGroup>
            <IconBox $color="#5D2384" $bg="#F4ECF8">
              <RiRouteLine size={24} />
            </IconBox>

            <div>
              <TimelineTitle>Your Counseling Journey Progress</TimelineTitle>
              <TimelineSubtitle>
                Follow the 7 milestone steps to complete your counseling journey.
              </TimelineSubtitle>
            </div>
          </TimelineTitleGroup>

          <Badge variant={completedCount === steps.length ? 'success' : 'primary'} size="md">
            {completedCount} of {steps.length} Steps Completed ({overallPercent}%)
          </Badge>
        </TimelineWidgetHeader>

        <TimelineList>
          {steps.map((step, idx) => {
            const isSessionCard = step.id === 5 || step.id === 6;
            const sessionNum = step.id === 5 ? 1 : 2;
            const sessionForCard = sessionNum === 1 ? session1 : session2;

            return (
              <TimelineItem key={step.id}>
                <NodeColumn>
                  <NodeDot $status={step.status}>
                    {step.status === 'completed' ? (
                      <RiCheckLine size={14} />
                    ) : step.status === 'current' ? (
                      <span
                        style={{ width: 8, height: 8, borderRadius: '50%', background: '#fff' }}
                      />
                    ) : (
                      <span style={{ fontSize: 10 }}>{step.id}</span>
                    )}
                  </NodeDot>

                  {idx < steps.length - 1 && <LineStem $completed={step.status === 'completed'} />}
                </NodeColumn>

                <ItemContent>
                  {isSessionCard ? (
                    /* Render Card layout matching user hand-drawn wireframe */
                    <SessionCardWrapper $status={step.status}>
                      <SessionCardHeader>
                        <SessionCardTitle>
                          Session {sessionNum}
                          {step.status === 'completed' && (
                            <Badge variant="success" size="sm">
                              Completed
                            </Badge>
                          )}
                          {step.status === 'current' &&
                            sessionForCard &&
                            !hasSessionEnded(sessionForCard) && (
                              isSessionLive(sessionForCard) ? (
                                <Badge variant="primary" size="sm">
                                  In Progress
                                </Badge>
                              ) : (
                                <Badge variant="info" size="sm">
                                  Scheduled
                                </Badge>
                              )
                            )}
                        </SessionCardTitle>

                        {/* The step turns "completed" the moment the student joins, so
                            Join also stays on a completed step until the session's end
                            time — lets the student rejoin after a dropped connection. */}
                        {(step.status === 'current' || step.status === 'completed') &&
                        sessionForCard &&
                        sessionForCard.status !== 'CANCELLED' &&
                        (isAssessmentSubmitted || !!sessionForCard.studentJoinedAt) &&
                        isWithinJoinWindow(sessionForCard) ? (
                          <SessionJoinButton
                            type="button"
                            onClick={() => handleStartSession(sessionNum)}
                          >
                            <RiVideoChatLine size={13} />
                            {sessionForCard.studentJoinedAt ? 'Rejoin' : 'Join'}
                          </SessionJoinButton>
                        ) : step.status === 'current' ? (
                          <SessionJoinButton
                            type="button"
                            $disabled
                            title={
                              !isAssessmentSubmitted
                                ? 'Complete the pre-counselling forms and Career Profiling to unlock Join'
                                : sessionForCard && hasJoinWindowClosed(sessionForCard)
                                ? 'This session has ended — it is now marked as a missed session'
                                : 'Join opens 10 minutes before your session starts'
                            }
                          >
                            Join
                          </SessionJoinButton>
                        ) : step.status === 'upcoming' ? (
                          <SessionJoinButton
                            type="button"
                            $disabled
                            title="Locked — Reach this step to join video call"
                          >
                            Join
                          </SessionJoinButton>
                        ) : null}
                      </SessionCardHeader>

                      <SessionDateTimeRow>
                        <RiCalendarLine size={13} style={{ color: '#6B7280', flexShrink: 0 }} />
                        <span>
                          {(sessionNum === 1 ? s1SlotStr : s2SlotStr) ||
                            (sessionNum === 1
                              ? 'Initial Career Exploration Call'
                              : 'kREATE & Stream Review Call')}
                        </span>
                      </SessionDateTimeRow>

                      {step.status === 'current' && (() => {
                        // Self-service cancel/reschedule needs 24 hours' notice before the
                        // session — inside that window the backend itself would 400.
                        const lockedOut = Boolean(
                          sessionForCard && isWithinRescheduleLockout(sessionForCard)
                        );
                        const lockoutReason = 'Needs 24 hours’ notice before the session — contact Admin for changes this close to it.';
                        return (
                          <SessionActionLinksRow>
                            {sessionNum !== 2 && (
                              <>
                                <Tooltip content={lockedOut ? lockoutReason : ''}>
                                  <SessionActionLink
                                    type="button"
                                    $danger
                                    disabled={lockedOut}
                                    onClick={() => setCancelModalSessionNum(sessionNum)}
                                  >
                                    <RiCloseCircleLine size={12} />
                                    Cancel
                                  </SessionActionLink>
                                </Tooltip>
                                <SessionLinkDivider>|</SessionLinkDivider>
                              </>
                            )}
                            <Tooltip content={lockedOut ? lockoutReason : ''}>
                              <SessionActionLink
                                type="button"
                                disabled={lockedOut}
                                onClick={() => handleRescheduleSession(sessionNum)}
                              >
                                <RiRefreshLine size={12} />
                                Reschedule
                              </SessionActionLink>
                            </Tooltip>
                          </SessionActionLinksRow>
                        );
                      })()}
                    </SessionCardWrapper>
                  ) : (
                    /* Regular timeline step layout */
                    <>
                      <ItemTextGroup>
                        <ItemTitle $status={step.status}>
                          {step.title}
                          {step.status === 'completed' && (
                            <span style={{ marginLeft: 8 }}>
                              <Badge variant="success" size="sm">
                                Completed
                              </Badge>
                            </span>
                          )}
                          {step.status === 'current' && (
                            <span style={{ marginLeft: 8 }}>
                              <Badge variant="primary" size="sm">
                                In Progress
                              </Badge>
                            </span>
                          )}
                          {step.attachedStatus}
                        </ItemTitle>
                        <ItemSubtext>{step.subtext}</ItemSubtext>
                      </ItemTextGroup>

                      {step.action && <div>{step.action}</div>}
                    </>
                  )}
                </ItemContent>
              </TimelineItem>
            );
          })}
        </TimelineList>
      </TimelineWidgetCard>

      {/* SEPARATE kREATE COMPASS REPORT WIDGET BLOCK */}
      {(() => {
        const isViewable = !!session1?.id && (isAssessmentSubmitted || isSession1Completed);
        const isDownloadable = isStudentFeedbackSubmitted && isParentFeedbackSubmitted;

        return (
          <TestWidgetCard style={{ borderLeftColor: isViewable ? '#16A34A' : '#9CA3AF' }}>
            <TestWidgetContent>
              <IconBox
                $color={isViewable ? '#16A34A' : '#6B7280'}
                $bg={isViewable ? '#DCFCE7' : '#F3F4F6'}
              >
                <RiCompass3Line size={24} />
              </IconBox>
              <TestWidgetInfo>
                <TestWidgetTitle>
                  kREATE Compass Report
                  {isViewable ? (
                    <Badge variant="success" size="sm">
                      Unlocked
                    </Badge>
                  ) : (
                    <Badge variant="default" size="sm">
                      Locked
                    </Badge>
                  )}
                </TestWidgetTitle>
                <TestWidgetDesc>
                  {!isViewable
                    ? 'Complete Career Profiling to unlock your kREATE Compass report.'
                    : !isDownloadable
                      ? 'Your kREATE Compass report is viewable online. Download will be unlocked after both the Student and Parent Feedback forms are completed.'
                      : 'Your comprehensive kREATE Compass report is complete and ready to view or download.'}
                </TestWidgetDesc>
              </TestWidgetInfo>
            </TestWidgetContent>

            {isViewable ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <Button
                  variant="primary"
                  size="md"
                  leftIcon={<RiEyeLine size={18} />}
                  onClick={() =>
                    navigate(ROUTES.GENERATE_REPORT.replace(':sessionId', session1?.id ?? ''))
                  }
                >
                  View kREATE Compass Report
                </Button>
                {isDownloadable ? (
                  <Button
                    variant="secondary"
                    size="md"
                    leftIcon={<RiPrinterLine size={18} />}
                    onClick={() => {
                      navigate(ROUTES.GENERATE_REPORT.replace(':sessionId', session1?.id ?? ''));
                      setTimeout(() => window.print(), 600);
                    }}
                  >
                    Download PDF
                  </Button>
                ) : (
                  <Tooltip content="Download is unlocked after both Student and Parent Feedback are completed">
                    <div>
                      <Button
                        variant="secondary"
                        size="md"
                        leftIcon={<RiPrinterLine size={18} />}
                        disabled
                        title="Download is unlocked after both Student and Parent Feedback are completed"
                      >
                        Download (Locked)
                      </Button>
                    </div>
                  </Tooltip>
                )}
              </div>
            ) : (
              <Button
                variant="secondary"
                size="md"
                leftIcon={<RiPrinterLine size={18} />}
                disabled
                title="Complete Career Profiling to unlock report"
              >
                View kREATE Compass Report (Locked)
              </Button>
            )}
          </TestWidgetCard>
        );
      })()}

      {/* Student Profile Form Modal */}
      <StudentProfileFormModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        student={me}
        initialName={me?.name || user?.name || 'Alex Johnson'}
        initialEmail={me?.email || user?.email || 'student@pwc.com'}
        onSuccess={() => setIsProfileModalOpen(false)}
      />

      {/* Cancel Session AlertModal — cancelling before Session 1 starts restarts booking
          from scratch, so this cancels both sessions together, not just Session 1. */}
      <AlertModal
        isOpen={cancelModalSessionNum !== null}
        onClose={() => setCancelModalSessionNum(null)}
        onConfirm={handleConfirmCancelSession}
        title="Cancel Your Booked Sessions?"
        description="Are you sure you want to cancel? Since Session 1 hasn't started yet, this cancels both Session 1 and Session 2 together — you can book new slots anytime."
        variant="danger"
        confirmText="Cancel Sessions"
        cancelText="Keep Sessions"
        isLoading={restartMutation.isPending}
      />
    </PortalContainer>
  );
};

export default StudentPortalPage;
