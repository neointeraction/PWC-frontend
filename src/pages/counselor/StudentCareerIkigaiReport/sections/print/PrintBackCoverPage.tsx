import React from 'react';
import { PrintBackCoverSheet } from '../../StudentCareerIkigaiReportPage.print.styles';

// Closing page: the client's contact poster as full-bleed artwork.
export const PrintBackCoverPage: React.FC = () => (
  // z-index 2: hides the fixed running header, as on the cover.
  <PrintBackCoverSheet $singleSheet style={{ zIndex: 2 }} />
);
