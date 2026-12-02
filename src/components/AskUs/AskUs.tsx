import React, { useEffect, useState } from 'react';
import styled, { keyframes } from 'styled-components';
import {
  RiQuestionAnswerLine,
  RiSendPlaneFill,
  RiMailLine,
  RiCloseLine,
  RiCheckboxCircleFill,
  RiQuestionMark,
  RiMore2Fill,
} from 'react-icons/ri';
import { Modal } from '@/components/Modal';
import { Button } from '@/components/Button';
import { useAuthStore } from '@/store';
import { useToast } from '@/hooks';
import { askUsService } from '@/services/askUs.service';
import { getApiErrorMessage } from '@/utils';

// UI mockup — "Ask Us" entry for students & counsellors. Questions are meant to land in the
// Design Destiny inbox with the sender's login email as reply-to (POST /ask-us).

const wobble = keyframes`
  0%, 100% { transform: rotate(-6deg) translateY(0); }
  50% { transform: rotate(4deg) translateY(-4px); }
`;

/* ---------- Sidebar card ---------- */

const SidebarCard = styled.button`
  position: relative;
  width: 100%;
  overflow: hidden;
  text-align: left;
  border: none;
  border-radius: 8px;
  padding: 12px 12px 14px;
  color: #fff;
  cursor: pointer;
  background:
    radial-gradient(circle at 100% 0%, rgba(250, 204, 21, 0.35) 0%, transparent 45%),
    linear-gradient(135deg, #3b0f7a 0%, #6d28d9 70%, #8b5cf6 100%);
  box-shadow: 0 6px 18px rgba(91, 33, 182, 0.25);
  transition:
    transform 0.15s ease,
    box-shadow 0.15s ease;

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 10px 24px rgba(91, 33, 182, 0.35);
  }
`;

const CardTop = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  font-weight: 700;

  span.icon {
    width: 24px;
    height: 24px;
    border-radius: 6px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: rgba(255, 255, 255, 0.18);
  }
`;

const CardTitle = styled.div`
  margin-top: 8px;
  font-size: 15px;
  font-weight: 800;
  line-height: 1.2;
`;

const Underline = styled.span`
  position: relative;
  white-space: nowrap;

  &::after {
    content: '';
    position: absolute;
    left: 0;
    right: 0;
    bottom: -3px;
    height: 3px;
    border-radius: 3px;
    background: #facc15;
  }
`;

const CardText = styled.div`
  margin-top: 8px;
  font-size: 11px;
  line-height: 1.4;
  color: rgba(255, 255, 255, 0.8);
`;

const CollapsedButton = styled.button`
  width: 40px;
  height: 40px;
  margin: 0 auto;
  display: flex;
  align-items: center;
  justify-content: center;
  border: none;
  border-radius: 8px;
  color: #fff;
  cursor: pointer;
  background: linear-gradient(135deg, #3b0f7a, #7c3aed);
`;

/* ---------- Modal ---------- */

const Banner = styled.div`
  position: relative;
  overflow: hidden;
  margin-bottom: 20px;
  padding: 22px 24px;
  border-radius: 8px;
  color: #fff;
  background:
    radial-gradient(circle at 92% 20%, rgba(250, 204, 21, 0.3) 0%, transparent 35%),
    linear-gradient(120deg, #2e0b63 0%, #5b21b6 55%, #7c3aed 100%);
`;

const BannerLabel = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 20px;
  font-weight: 700;

  span.icon {
    width: 32px;
    height: 32px;
    border-radius: 8px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: rgba(255, 255, 255, 0.18);
  }

  span.sep {
    width: 2px;
    height: 22px;
    background: rgba(255, 255, 255, 0.7);
  }
`;

const BannerTitle = styled.h2`
  margin: 10px 0 0;
  font-size: 26px;
  font-weight: 800;
  color: #fff;
`;

const BannerText = styled.p`
  margin: 12px 0 0;
  max-width: 420px;
  font-size: 13px;
  line-height: 1.5;
  color: rgba(255, 255, 255, 0.85);
`;

const Bubbles = styled.div`
  position: absolute;
  right: 28px;
  top: 26px;
  width: 96px;
  height: 80px;
  animation: ${wobble} 4s ease-in-out infinite;

  @media (max-width: 560px) {
    display: none;
  }
`;

const BubbleBig = styled.div`
  position: absolute;
  left: 0;
  top: 0;
  width: 62px;
  height: 62px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #5b21b6;
  background: #fff;
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.2);
`;

const BubbleSmall = styled.div`
  position: absolute;
  right: 0;
  bottom: 0;
  width: 46px;
  height: 36px;
  border-radius: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #7c2d12;
  background: #facc15;
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.2);
`;

const BannerClose = styled.button`
  position: absolute;
  top: 10px;
  right: 10px;
  width: 30px;
  height: 30px;
  border: none;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  background: rgba(255, 255, 255, 0.15);
  cursor: pointer;
  z-index: 1;

  &:hover {
    background: rgba(255, 255, 255, 0.28);
  }
`;

const FieldLabel = styled.label`
  display: block;
  margin-bottom: 8px;
  font-size: ${({ theme }) => theme.fontSize.sm};
  font-weight: 600;
  color: ${({ theme }) => theme.colors.text};
`;

const TextArea = styled.textarea`
  width: 100%;
  min-height: 130px;
  padding: 12px 14px;
  font: inherit;
  font-size: ${({ theme }) => theme.fontSize.base};
  line-height: 1.55;
  color: ${({ theme }) => theme.colors.text};
  background: ${({ theme }) => theme.colors.surface};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: 6px;
  resize: vertical;

  &:focus {
    outline: none;
    border-color: ${({ theme }) => theme.colors.primary};
    box-shadow: 0 0 0 3px ${({ theme }) => theme.colors.primaryLight};
  }
`;

const MetaRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-top: 8px;
  font-size: 12px;
  color: ${({ theme }) => theme.colors.textMuted};
`;

const ReplyTo = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 6px;

  strong {
    color: ${({ theme }) => theme.colors.text};
    font-weight: 600;
  }
`;

const SuccessBox = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 10px;
  padding: 12px 0 4px;

  svg {
    color: ${({ theme }) => theme.colors.success};
  }

  h3 {
    margin: 0;
    font-size: 18px;
    color: ${({ theme }) => theme.colors.text};
  }

  p {
    margin: 0;
    max-width: 380px;
    font-size: 14px;
    line-height: 1.55;
    color: ${({ theme }) => theme.colors.textSecondary};
  }
`;

const MAX_LEN = 500;

/* ---------- Modal component ---------- */

interface AskUsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AskUsModal: React.FC<AskUsModalProps> = ({ isOpen, onClose }) => {
  const loginEmail = useAuthStore(s => s.user?.email) || '';
  const toast = useToast();
  const [question, setQuestion] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isSent, setIsSent] = useState(false);
  const [replyTo, setReplyTo] = useState('');
  const email = replyTo || loginEmail;

  useEffect(() => {
    if (!isOpen) {
      setQuestion('');
      setIsSending(false);
      setIsSent(false);
      setReplyTo('');
    }
  }, [isOpen]);

  const handleSubmit = async () => {
    if (!question.trim()) {
      toast.error('Question Required', 'Please type your career-related question.');
      return;
    }
    setIsSending(true);
    try {
      const receipt = await askUsService.submit(question.trim());
      setReplyTo(receipt.replyTo);
      setIsSent(true);
    } catch (err) {
      const status = (err as { response?: { status?: number } })?.response?.status;
      const message =
        status === 429
          ? 'You have reached the limit of 5 questions per hour. Please try again later.'
          : status === 502
            ? "We couldn't send your question right now. Please try again."
            : getApiErrorMessage(err);
      toast.error('Could not send your question', message);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="lg"
      footer={
        isSent ? (
          <div style={{ display: 'flex', justifyContent: 'flex-end', width: '100%' }}>
            <Button onClick={onClose}>Done</Button>
          </div>
        ) : (
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', width: '100%' }}>
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button
              leftIcon={<RiSendPlaneFill size={16} />}
              onClick={handleSubmit}
              isLoading={isSending}
              disabled={!question.trim()}
            >
              Submit Your Question
            </Button>
          </div>
        )
      }
    >
      <Banner>
        <BannerClose type="button" onClick={onClose} aria-label="Close">
          <RiCloseLine size={18} />
        </BannerClose>
        <BannerLabel>
          <span className="icon">
            <RiQuestionAnswerLine size={18} />
          </span>
          <span className="sep" />
          Ask Us
        </BannerLabel>
        <BannerTitle>
          Curious about a <Underline>career?</Underline>
        </BannerTitle>
        <BannerText>
          Have a question about a profession, career path, or industry? Send us your query and we'll
          get back to you.
        </BannerText>
        <Bubbles aria-hidden>
          <BubbleBig>
            <RiQuestionMark size={34} />
          </BubbleBig>
          <BubbleSmall>
            <RiMore2Fill size={22} style={{ transform: 'rotate(90deg)' }} />
          </BubbleSmall>
        </Bubbles>
      </Banner>

      {isSent ? (
        <SuccessBox>
          <RiCheckboxCircleFill size={48} />
          <p>
            Thanks for reaching out. Our career experts will reply to <strong>{email}</strong> soon.
          </p>
        </SuccessBox>
      ) : (
        <>
          <FieldLabel htmlFor="ask-us-question">Your question</FieldLabel>
          <TextArea
            id="ask-us-question"
            placeholder="Type your career-related question here…"
            value={question}
            maxLength={MAX_LEN}
            onChange={e => setQuestion(e.target.value)}
            autoFocus
          />
          <MetaRow>
            <ReplyTo>
              <RiMailLine size={14} /> We'll reply to <strong>{email}</strong>
            </ReplyTo>
            <span>
              {question.length}/{MAX_LEN}
            </span>
          </MetaRow>
        </>
      )}
    </Modal>
  );
};

/* ---------- Sidebar entry ---------- */

export const AskUsSidebarCard: React.FC<{ collapsed: boolean }> = ({ collapsed }) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      {collapsed ? (
        <CollapsedButton type="button" onClick={() => setIsOpen(true)} aria-label="Ask Us">
          <RiQuestionAnswerLine size={18} />
        </CollapsedButton>
      ) : (
        <SidebarCard type="button" onClick={() => setIsOpen(true)}>
          <CardTop>
            <span className="icon">
              <RiQuestionAnswerLine size={14} />
            </span>
            Ask Us
          </CardTop>
          <CardTitle>
            Curious about a <Underline>career?</Underline>
          </CardTitle>
          <CardText>Send us your question and we'll get back to you.</CardText>
        </SidebarCard>
      )}
      <AskUsModal isOpen={isOpen} onClose={() => setIsOpen(false)} />
    </>
  );
};
