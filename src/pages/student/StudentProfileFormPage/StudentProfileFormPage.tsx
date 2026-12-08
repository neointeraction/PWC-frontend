import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AxiosError } from 'axios';
import {
  RiUser3Line,
  RiMailLine,
  RiPhoneLine,
  RiBriefcaseLine,
  RiBuilding4Line,
  RiCheckLine,
  RiUserHeartLine,
  RiArrowLeftLine,
} from 'react-icons/ri';
import { Input } from '@/components/Input';
import { Button } from '@/components/Button';
import { Select } from '@/components/Select';
import {
  ACADEMIC_STREAMS,
  SUB_STREAMS_BY_STREAM,
  OTHER_SUB_STREAM,
  requiresStream,
  AcademicStream,
} from '@/constants/academicStreams';
import { Tooltip } from '@/components/Tooltip';
import { SuccessModal } from '@/components/SuccessModal';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { ROUTES } from '@/constants';
import { useToast, useCurrentStudent } from '@/hooks';
import { studentService, StudentSelfUpdate } from '@/services/student.service';
import { useAuthStore } from '@/store';
import { getApiErrorMessage } from '@/utils';
import {
  FormPageContainer,
  SingleUnifiedCard,
  DocumentHeaderRow,
  HeaderBackButton,
  DocTitle,
  IntroGreetingNotice,
  GreetingHeadline,
  GreetingParagraph,
  SectionBlock,
  SectionHeader,
  SectionHeaderIcon,
  SectionBody,
  FormRow,
  FormFooterActions,
} from './StudentProfileFormPage.styles';

const studentProfileSchema = z.object({
  // FEW DETAILS ABOUT YOU
  studentFullName: z.string().trim().min(1, 'Full name is required'),
  studentMobile: z.string().optional(),
  studentWhatsapp: z.string().optional(),
  studentEmail: z.string().optional(),
  alternateMobile: z.string().optional(),
  alternateEmail: z
    .string()
    .trim()
    .email('Enter a valid email address')
    .optional()
    .or(z.literal('')),

  // FATHER'S DETAILS
  fatherFullName: z.string().optional(),
  fatherOccupation: z.string().optional(),
  fatherEmployer: z.string().optional(),
  fatherMobile: z.string().optional(),
  fatherWhatsapp: z.string().optional(),
  fatherEmail: z
    .string()
    .min(1, "Father's email is required to send the Pre-Counselling form")
    .email('Enter a valid email address'),

  // ACADEMIC STREAM (Class 11/12 only)
  stream: z.string().optional(),
  subStream: z.string().optional(),
  subStreamOther: z.string().optional(),

  // MOTHER'S DETAILS
  motherFullName: z.string().optional(),
  motherOccupation: z.string().optional(),
  motherEmployer: z.string().optional(),
});

type StudentProfileFormData = z.infer<typeof studentProfileSchema>;

export const StudentProfileFormPage: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const queryClient = useQueryClient();
  const { data: me } = useCurrentStudent();

  const {
    register,
    control,
    watch,
    setValue,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<StudentProfileFormData>({
    resolver: zodResolver(studentProfileSchema),
    defaultValues: {
      studentFullName: '',
      studentMobile: '',
      studentWhatsapp: '',
      studentEmail: '',
      alternateMobile: '',
      alternateEmail: '',

      fatherFullName: '',
      fatherOccupation: '',
      fatherEmployer: '',
      fatherMobile: '',
      fatherWhatsapp: '',
      fatherEmail: '',

      motherFullName: '',
      motherOccupation: '',
      motherEmployer: '',
      stream: '',
      subStream: '',
      subStreamOther: '',
    },
  });

  const needsStream = requiresStream(me?.division?.className, me?.cohort?.code);
  const selectedStream = watch('stream') as AcademicStream | '';
  const isOtherSubStream = watch('subStream') === OTHER_SUB_STREAM;

  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
  const [pendingData, setPendingData] = useState<StudentProfileFormData | null>(null);

  // Prefill from the logged-in student's real record once it loads.
  useEffect(() => {
    if (!me) return;
    // A saved sub-stream that isn't in the stream's list was typed via "Others".
    const knownSubStreams = SUB_STREAMS_BY_STREAM[me.stream as AcademicStream] ?? [];
    const isCustomSubStream = !!me.subStream && !knownSubStreams.includes(me.subStream);
    reset({
      studentFullName: me.name || '',
      studentMobile: me.mobile || '',
      studentWhatsapp: me.whatsappNumber || '',
      studentEmail: me.email || '',
      alternateMobile: me.alternateMobile || '',
      alternateEmail: me.alternateEmail || '',
      fatherFullName: me.father?.name || '',
      fatherOccupation: me.father?.occupation || '',
      fatherEmployer: me.father?.employer || '',
      fatherMobile: me.parentMobile || '',
      fatherWhatsapp: me.father?.whatsapp || '',
      fatherEmail: me.parentEmail || '',
      motherFullName: me.mother?.name || '',
      motherOccupation: me.mother?.occupation || '',
      motherEmployer: me.mother?.employer || '',
      stream: me.stream || '',
      subStream: isCustomSubStream ? OTHER_SUB_STREAM : me.subStream || '',
      subStreamOther: isCustomSubStream ? me.subStream : '',
    });
  }, [me, reset]);

  // confirm-profile takes no body and just flips DRAFT -> PROFILE_COMPLETED using whatever
  // is already saved on the Student record, so edited fields must be PATCHed to /students/me
  // first — otherwise they're lost and the parent pre-counselling email goes out with stale data.
  // updateMe's response is the actual persisted record — the name change only actually applies
  // while workflowStatus is still DRAFT (the backend silently ignores it after confirm-profile),
  // so this is used (rather than the raw form input) to push the navbar's cached name in sync
  // with what the backend really saved.
  const submitMutation = useMutation({
    mutationFn: async (payload: StudentSelfUpdate) => {
      const updated = await studentService.updateMe(payload);
      try {
        await studentService.confirmProfile(me!.id);
      } catch (err) {
        // 409 = already confirmed (not DRAFT) — the updateMe PATCH above still went
        // through, so treat this as done rather than an error.
        if (!(err instanceof AxiosError && err.response?.status === 409)) throw err;
      }
      return updated;
    },
    onSuccess: updated => {
      queryClient.invalidateQueries({ queryKey: ['student-me'] });
      const authUser = useAuthStore.getState().user;
      if (authUser && authUser.name !== updated.name) {
        useAuthStore.getState().setUser({ ...authUser, name: updated.name });
      }
      setIsSuccessModalOpen(true);
    },
    onError: (err: unknown) => {
      toast.error('Error', getApiErrorMessage(err, 'Failed to save your profile.'));
    },
  });

  // The profile is one-time: once it has been submitted (status moved past DRAFT) it can't
  // be edited again, so send the student back to the portal. Skipped while a submission is
  // in flight / the success modal is showing so the confirmation isn't cut short.
  useEffect(() => {
    if (!me || me.workflowStatus === 'DRAFT') return;
    if (submitMutation.isPending || isSuccessModalOpen) return;
    navigate(ROUTES.STUDENT_PORTAL, { replace: true });
  }, [me, submitMutation.isPending, isSuccessModalOpen, navigate]);

  // Map the form fields to the whitelisted self-service payload PATCH /students/me accepts.
  // Note: there's no fatherEmail column — fatherEmail is required (it's what the
  // Pre-Counselling form is actually sent to) so it's the one saved as parentEmail, and
  // fatherMobile is saved as parentMobile — see docs/db-design.md. The student's own
  // email/mobile (identity fields, not accepted by /students/me) are intentionally left
  // out of this payload. The full name is split into firstName/lastName using the app's
  // convention (single-word name => lastName repeats firstName, since the backend
  // requires a non-empty lastName).
  const buildProfilePayload = (data: StudentProfileFormData): StudentSelfUpdate => {
    const nameParts = data.studentFullName.trim().split(/\s+/);
    const firstName = nameParts[0];
    const lastName = nameParts.slice(1).join(' ') || firstName;
    return {
      firstName,
      lastName,
      whatsappNumber: data.studentWhatsapp?.trim() || undefined,
      alternateMobile: data.alternateMobile?.trim() || undefined,
      alternateEmail: data.alternateEmail?.trim() || undefined,
      parentMobile: data.fatherMobile?.trim() || undefined,
      parentEmail: data.fatherEmail?.trim() || undefined,
      fatherWhatsapp: data.fatherWhatsapp?.trim() || undefined,
      fatherName: data.fatherFullName?.trim() || undefined,
      fatherOccupation: data.fatherOccupation?.trim() || undefined,
      fatherEmployer: data.fatherEmployer?.trim() || undefined,
      motherName: data.motherFullName?.trim() || undefined,
      motherOccupation: data.motherOccupation?.trim() || undefined,
      motherEmployer: data.motherEmployer?.trim() || undefined,
      ...(needsStream
        ? {
            stream: data.stream,
            subStream:
              data.subStream === OTHER_SUB_STREAM ? data.subStreamOther?.trim() : data.subStream,
          }
        : {}),
    };
  };

  const onSubmit = (data: StudentProfileFormData) => {
    if (needsStream) {
      if (!data.stream) {
        setError('stream', { message: 'Please select your stream' });
        return;
      }
      if (!data.subStream) {
        setError('subStream', { message: 'Please select your sub-stream' });
        return;
      }
      if (data.subStream === OTHER_SUB_STREAM && !data.subStreamOther?.trim()) {
        setError('subStreamOther', { message: 'Please enter your sub-stream' });
        return;
      }
    }
    // Validation passed — ask the student to confirm before actually submitting.
    setPendingData(data);
  };

  const handleConfirmSubmit = () => {
    const data = pendingData;
    if (!data) return;
    setPendingData(null);
    if (!me?.id) {
      // No student record resolved yet — fall back so the page still completes.
      localStorage.setItem('pwc_student_profile_completed', 'true');
      setIsSuccessModalOpen(true);
      return;
    }
    submitMutation.mutate(buildProfilePayload(data));
  };

  const handleProceedToDashboard = () => {
    setIsSuccessModalOpen(false);
    toast.success(
      'Profile Saved Successfully!',
      'Your profile details have been saved. You can now proceed to the Pre-Counselling Form.'
    );
    navigate(ROUTES.STUDENT_PORTAL);
  };

  return (
    <FormPageContainer>
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <SingleUnifiedCard>
          {/* Header */}
          <DocumentHeaderRow>
            <Tooltip content="Back to Student Portal" position="right">
              <HeaderBackButton
                type="button"
                onClick={() => navigate(ROUTES.STUDENT_PORTAL)}
                aria-label="Back to Student Portal"
              >
                <RiArrowLeftLine size={18} />
              </HeaderBackButton>
            </Tooltip>

            <DocTitle>Champion&apos;s Profile</DocTitle>
          </DocumentHeaderRow>

          {/* Notice Card */}
          <IntroGreetingNotice>
            <GreetingHeadline>Hello Champion,</GreetingHeadline>
            <GreetingParagraph>
              Before you get started, a quick note on why this page matters.
            </GreetingParagraph>
            <GreetingParagraph>
              Everything from here on reminders, links, forms and updates, will be sent to you only
              through WhatsApp and Email, based on the details you enter below.
            </GreetingParagraph>
            <GreetingHeadline>
              We won&apos;t be calling you at any point in the programme.
            </GreetingHeadline>
            <GreetingParagraph>
              So please take a moment to enter accurate details. It&apos;s the only way we&apos;ll be
              able to reach you at the right time, with the right information.
            </GreetingParagraph>
            <GreetingParagraph style={{ fontWeight: 600 }}>
              Let&apos;s get started!
            </GreetingParagraph>
          </IntroGreetingNotice>

          {/* SECTION 1 — FEW DETAILS ABOUT YOU */}
          <SectionBlock>
            <SectionHeader>
              <SectionHeaderIcon>
                <RiUser3Line size={18} />
              </SectionHeaderIcon>
              <span>FEW DETAILS ABOUT YOU</span>
            </SectionHeader>
            <SectionBody>
              <FormRow>
                <Input
                  label="Full Name"
                  placeholder="e.g. Aarav Sharma"
                  leftIcon={<RiUser3Line size={18} />}
                  error={errors.studentFullName?.message}
                  {...register('studentFullName')}
                />
                <Input
                  label="Mobile Number"
                  type="tel"
                  placeholder="10-digit mobile number"
                  leftIcon={<RiPhoneLine size={18} />}
                  error={errors.studentMobile?.message}
                  {...register('studentMobile')}
                />
              </FormRow>

              <FormRow>
                <Input
                  label="WhatsApp Number"
                  type="tel"
                  placeholder="WhatsApp mobile number"
                  leftIcon={<RiPhoneLine size={18} />}
                  error={errors.studentWhatsapp?.message}
                  {...register('studentWhatsapp')}
                />
                <Input
                  label="Email ID"
                  type="email"
                  placeholder="For session links & updates"
                  leftIcon={<RiMailLine size={18} />}
                  error={errors.studentEmail?.message}
                  {...register('studentEmail')}
                />
              </FormRow>

              <FormRow>
                <Input
                  label="Alternate Mobile Number (Optional)"
                  type="tel"
                  placeholder="A second way to reach you"
                  leftIcon={<RiPhoneLine size={18} />}
                  error={errors.alternateMobile?.message}
                  {...register('alternateMobile')}
                />
                <Input
                  label="Alternate Email ID (Optional)"
                  type="email"
                  placeholder="Backup email address"
                  leftIcon={<RiMailLine size={18} />}
                  error={errors.alternateEmail?.message}
                  {...register('alternateEmail')}
                />
              </FormRow>
            </SectionBody>
          </SectionBlock>

          {/* SECTION 2 — FATHER'S DETAILS */}
          <SectionBlock>
            <SectionHeader>
              <SectionHeaderIcon>
                <RiUserHeartLine size={18} />
              </SectionHeaderIcon>
              <span>FATHER&apos;S DETAILS</span>
            </SectionHeader>
            <SectionBody>
              <FormRow>
                <Input
                  label="Full Name"
                  placeholder="Name in full"
                  leftIcon={<RiUser3Line size={18} />}
                  error={errors.fatherFullName?.message}
                  {...register('fatherFullName')}
                />
                <Input
                  label="Occupation / Designation"
                  placeholder="Current occupation or job title"
                  leftIcon={<RiBriefcaseLine size={18} />}
                  error={errors.fatherOccupation?.message}
                  {...register('fatherOccupation')}
                />
              </FormRow>

              <FormRow>
                <Input
                  label="Organisation / Employer"
                  placeholder="Name of the company or organisation"
                  leftIcon={<RiBuilding4Line size={18} />}
                  error={errors.fatherEmployer?.message}
                  {...register('fatherEmployer')}
                />
                <Input
                  label="Mobile Number"
                  type="tel"
                  placeholder="10-digit mobile number"
                  leftIcon={<RiPhoneLine size={18} />}
                  error={errors.fatherMobile?.message}
                  {...register('fatherMobile')}
                />
              </FormRow>

              <FormRow>
                <Input
                  label="WhatsApp Mobile Number"
                  type="tel"
                  placeholder="For communication to be sent for Pre-counselling form & Feedback form"
                  leftIcon={<RiPhoneLine size={18} />}
                  error={errors.fatherWhatsapp?.message}
                  {...register('fatherWhatsapp')}
                />
                <Input
                  label="Email ID *"
                  type="email"
                  placeholder="For sending Pre-counselling form & Feedback form"
                  leftIcon={<RiMailLine size={18} />}
                  error={errors.fatherEmail?.message}
                  {...register('fatherEmail')}
                />
              </FormRow>
            </SectionBody>
          </SectionBlock>

          {/* SECTION 3 — MOTHER'S DETAILS */}
          <SectionBlock>
            <SectionHeader>
              <SectionHeaderIcon>
                <RiUserHeartLine size={18} />
              </SectionHeaderIcon>
              <span>MOTHER&apos;S DETAILS</span>
            </SectionHeader>
            <SectionBody>
              <FormRow>
                <Input
                  label="Full Name"
                  placeholder="Name in full"
                  leftIcon={<RiUser3Line size={18} />}
                  error={errors.motherFullName?.message}
                  {...register('motherFullName')}
                />
                <Input
                  label="Occupation / Designation"
                  placeholder="Current occupation or job title"
                  leftIcon={<RiBriefcaseLine size={18} />}
                  error={errors.motherOccupation?.message}
                  {...register('motherOccupation')}
                />
              </FormRow>

              <FormRow>
                <Input
                  label="Organisation / Employer (if applicable)"
                  placeholder="Name of the company or organisation"
                  leftIcon={<RiBuilding4Line size={18} />}
                  error={errors.motherEmployer?.message}
                  {...register('motherEmployer')}
                />
              </FormRow>
            </SectionBody>
          </SectionBlock>

          {/* ACADEMIC STREAM — Class 11/12 only */}
          {needsStream && (
            <SectionBlock>
              <SectionHeader>
                <SectionHeaderIcon>
                  <RiBriefcaseLine size={18} />
                </SectionHeaderIcon>
                <span>YOUR ACADEMIC STREAM</span>
              </SectionHeader>
              <SectionBody>
                <FormRow>
                  <Controller
                    name="stream"
                    control={control}
                    render={({ field }) => (
                      <Select
                        label="Stream *"
                        placeholder="Select your stream"
                        options={ACADEMIC_STREAMS.map(v => ({ value: v, label: v }))}
                        value={field.value || ''}
                        error={errors.stream?.message}
                        onChange={e => {
                          field.onChange(e.target.value);
                          setValue('subStream', '');
                          setValue('subStreamOther', '');
                        }}
                      />
                    )}
                  />
                  <Controller
                    name="subStream"
                    control={control}
                    render={({ field }) => (
                      <Select
                        key={selectedStream || 'none'}
                        label="Sub-Stream *"
                        placeholder={selectedStream ? 'Select your sub-stream' : 'Select a stream first'}
                        disabled={!selectedStream}
                        options={(selectedStream
                          ? [...(SUB_STREAMS_BY_STREAM[selectedStream] ?? []), OTHER_SUB_STREAM]
                          : []
                        ).map(v => ({ value: v, label: v }))}
                        value={field.value || ''}
                        error={errors.subStream?.message}
                        onChange={e => {
                          field.onChange(e.target.value);
                          if (e.target.value !== OTHER_SUB_STREAM) setValue('subStreamOther', '');
                        }}
                      />
                    )}
                  />
                </FormRow>
                {isOtherSubStream && (
                  <FormRow>
                    <Input
                      label="Your Sub-Stream *"
                      placeholder="Type your sub-stream"
                      error={errors.subStreamOther?.message}
                      {...register('subStreamOther')}
                    />
                  </FormRow>
                )}
              </SectionBody>
            </SectionBlock>
          )}

          {/* Card Footer Actions */}
          <FormFooterActions>
            <Button
              type="button"
              variant="secondary"
              size="md"
              leftIcon={<RiArrowLeftLine size={18} />}
              onClick={() => navigate(ROUTES.STUDENT_PORTAL)}
            >
              Cancel & Return
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="md"
              leftIcon={<RiCheckLine size={18} />}
              isLoading={submitMutation.isPending}
            >
              Save & Submit Profile
            </Button>
          </FormFooterActions>
        </SingleUnifiedCard>
      </form>

      <ConfirmDialog
        isOpen={!!pendingData}
        onClose={() => setPendingData(null)}
        onConfirm={handleConfirmSubmit}
        title="Submit Profile Details?"
        description="Please review your details before submitting. Once submitted, these details cannot be changed later."
        confirmLabel="Yes, Submit"
        cancelLabel="Review Again"
      />

      {/* Submission Success Modal with Animated Icon Treatment */}
      <SuccessModal
        isOpen={isSuccessModalOpen}
        onClose={handleProceedToDashboard}
        title="Profile Submitted Successfully"
        message="Thank you for taking the time to fill this form carefully. Let’s move on to the next step."
        confirmText="Proceed to Dashboard"
        onConfirm={handleProceedToDashboard}
        size="md"
      />
    </FormPageContainer>
  );
};

export default StudentProfileFormPage;
