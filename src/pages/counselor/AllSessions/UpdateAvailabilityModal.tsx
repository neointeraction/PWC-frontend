import React, { useState, useCallback } from 'react';
import { RiDeleteBinLine, RiSave3Line } from 'react-icons/ri';
import styled from 'styled-components';
import { Modal } from '@/components/Modal';
import { Badge } from '@/components/Badge';
import { FileUpload } from '@/components/FileUpload';
import { Table, Column } from '@/components/Table';
import { Button } from '@/components/Button';
import { Tooltip } from '@/components/Tooltip';
import { parseExcelFile, toISODate, toHHMM, normalizeCounsellorCode } from '@/utils/excelParser';
import { useAuthStore } from '@/store/auth.store';
import { useToast } from '@/hooks';

// UI mockup — mirrors the admin "Add Counselors to Project" availability-sheet upload
// (master's AddCounselorModal). Submit saves the parsed slots via the page's onSave (POST /sessions/slots).

const ModalBodyWrapper = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.md};
`;

const SummaryRow = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
  font-size: ${({ theme }) => theme.fontSize.sm};
  color: ${({ theme }) => theme.colors.textSecondary};
`;

const ActionIconButton = styled.button`
  width: 32px;
  height: 32px;
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: 4px;
  background-color: ${({ theme }) => theme.colors.surface};
  color: ${({ theme }) => theme.colors.danger};
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.15s ease;

  &:hover {
    border-color: ${({ theme }) => theme.colors.danger};
    background-color: ${({ theme }) => theme.colors.surfaceHover};
  }
`;

interface AvailabilityRow {
  counsellorCode: string;
  name: string;
  slots: { date: string; startTime: string; endTime: string }[];
  matchStatus: 'matched' | 'new';
}

interface UpdateAvailabilityModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectName: string;
  /** The logged-in counsellor's own code; sheet rows must match it. */
  ownCounsellorCode?: string;
  /** Saves the uploaded slots; resolves with how many were added. Rejects on failure (the page toasts). */
  onSave: (slots: { date: string; startTime: string; endTime: string }[]) => Promise<{ added: number; skipped: number }>;
  isSaving?: boolean;
}

export const UpdateAvailabilityModal: React.FC<UpdateAvailabilityModalProps> = ({
  isOpen,
  onClose,
  projectName,
  ownCounsellorCode,
  onSave,
  isSaving,
}) => {
  const [availabilityList, setAvailabilityList] = useState<AvailabilityRow[]>([]);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const userName = useAuthStore(s => s.user?.name) || '';
  const toast = useToast();

  const handleFileSelect = useCallback(
    async (file: File) => {
      setSelectedFile(file);
      setIsProcessing(true);

      try {
        const rows = await parseExcelFile(file);

        if (rows.length === 0) {
          toast.error('Empty File', 'The uploaded file contains no data rows.');
          setIsProcessing(false);
          return;
        }

        // Availability sheet: group rows by Counsellor ID, collecting their slots.
        const byCode = new Map<string, AvailabilityRow>();
        for (const row of rows) {
          const code = (
            row['Counsellor ID'] ||
            row['Counselor ID'] ||
            row['counsellorCode'] ||
            row['Code'] ||
            ''
          ).trim();
          if (!code) continue;
          if (!byCode.has(code)) {
            byCode.set(code, {
              counsellorCode: code,
              name: userName,
              slots: [],
              matchStatus: 'matched',
            });
          }
          const date = toISODate(row['Date'] || row['date'] || '');
          const startTime = toHHMM(row['Start Time'] || row['startTime'] || row['Start'] || '');
          const endTime = toHHMM(row['End Time'] || row['endTime'] || row['End'] || '');
          if (date && startTime && endTime) {
            byCode.get(code)!.slots.push({ date, startTime, endTime });
          }
        }

        if (byCode.size === 0) {
          toast.error(
            'Invalid Format',
            'No valid rows. Ensure columns: Counsellor ID, Date, Start Time, End Time.'
          );
          setIsProcessing(false);
          return;
        }

        // A counsellor may only upload their own availability.
        if (ownCounsellorCode) {
          const own = normalizeCounsellorCode(ownCounsellorCode);
          const others = Array.from(byCode.keys()).filter(c => normalizeCounsellorCode(c) !== own);
          if (others.length > 0) {
            toast.error(
              'Wrong Counsellor ID',
              `This sheet contains availability for another counsellor (${others.slice(0, 3).join(', ')}${
                others.length > 3 ? ` +${others.length - 3} more` : ''
              }). You can only upload your own availability (${ownCounsellorCode}).`
            );
            setSelectedFile(null);
            setIsProcessing(false);
            return;
          }
        }

        const parsed = Array.from(byCode.values());
        setAvailabilityList(prev => [...prev, ...parsed]);
        const totalSlots = parsed.reduce((n, p) => n + p.slots.length, 0);
        toast.success('Availability Loaded', `${totalSlots} slot(s) loaded from the sheet.`);
      } catch {
        toast.error('Parse Error', 'Failed to parse the uploaded file.');
      } finally {
        setIsProcessing(false);
      }
    },
    [toast, userName, ownCounsellorCode]
  );

  const handleFileRemove = useCallback(() => {
    setSelectedFile(null);
  }, []);

  const handleRemoveRow = (row: AvailabilityRow) => {
    setAvailabilityList(prev => prev.filter(c => c.counsellorCode !== row.counsellorCode));
    toast.info('Availability Removed', 'Removed from the list.');
  };

  const totalSlots = availabilityList.reduce((n, p) => n + p.slots.length, 0);

  const handleSave = async () => {
    if (availabilityList.length === 0) {
      toast.error('No Availability', 'Please upload your availability sheet.');
      return;
    }
    let result: { added: number; skipped: number };
    try {
      result = await onSave(availabilityList.flatMap(a => a.slots));
    } catch {
      return;
    }
    toast.success(
      'Availability Updated',
      `${result.added} slot(s) added to your availability.` +
        (result.skipped > 0 ? ` ${result.skipped} skipped (already in your availability).` : '')
    );
    setAvailabilityList([]);
    setSelectedFile(null);
    onClose();
  };

  const matchedCount = availabilityList.filter(c => c.matchStatus === 'matched').length;
  const newCount = availabilityList.filter(c => c.matchStatus === 'new').length;

  const columns: Column<AvailabilityRow>[] = [
    {
      key: 'counsellorCode',
      header: 'Counsellor ID',
    },
    {
      key: 'name',
      header: 'Name',
      render: row => row.name || '—',
    },
    {
      key: 'slots',
      header: 'Slots',
      render: row => row.slots.length,
    },
    {
      key: 'matchStatus',
      header: 'Status',
      render: row => (
        <Badge variant={row.matchStatus === 'matched' ? 'success' : 'warning'}>
          {row.matchStatus === 'matched' ? 'Matched' : 'New'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Action',
      width: '60px',
      render: row => (
        <Tooltip content="Remove">
          <ActionIconButton type="button" aria-label="Remove" onClick={() => handleRemoveRow(row)}>
            <RiDeleteBinLine size={16} />
          </ActionIconButton>
        </Tooltip>
      ),
    },
  ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Update My Availability"
      subtitle={`Upload your availability for ${projectName}`}
      size="lg"
      footer={
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', width: '100%' }}>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={availabilityList.length === 0}
            isLoading={isSaving}
            leftIcon={<RiSave3Line size={16} />}
          >
            Update Availability {totalSlots > 0 ? `(${totalSlots})` : ''}
          </Button>
        </div>
      }
    >
      <ModalBodyWrapper>
        <FileUpload
          label="Availability Sheet"
          hint="Availability sheet — columns: Counsellor ID, Date, Start Time, End Time"
          onFileSelect={handleFileSelect}
          onFileRemove={handleFileRemove}
          selectedFile={selectedFile}
        />

        <SummaryRow>
          <span>
            <strong>{matchedCount}</strong> matched
          </span>
          <span>•</span>
          <span>
            <strong>{newCount}</strong> new
          </span>
          <span>•</span>
          <span>
            <strong>{totalSlots}</strong> slots
          </span>
        </SummaryRow>

        {availabilityList.length > 0 && (
          <div style={{ marginTop: '12px' }}>
            <Table
              columns={columns}
              data={availabilityList}
              isLoading={isProcessing}
              keyExtractor={row => row.counsellorCode}
              emptyMessage="No availability added yet."
            />
          </div>
        )}
      </ModalBodyWrapper>
    </Modal>
  );
};

export default UpdateAvailabilityModal;
