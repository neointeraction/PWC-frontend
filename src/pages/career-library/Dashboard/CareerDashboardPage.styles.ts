import styled, { css, keyframes } from 'styled-components';

const floatY = keyframes`
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-6px); }
`;

const fadeUp = keyframes`
  from { opacity: 0; transform: translateY(12px); }
  to { opacity: 1; transform: translateY(0); }
`;

export const Container = styled.div`
  display: flex;
  flex-direction: column;
  gap: 28px;
  padding-bottom: 32px;
`;

/* ---------- Hero ---------- */

export const Hero = styled.section`
  position: relative;
  overflow: hidden;
  border-radius: 8px;
  min-height: 240px;
  padding: 40px 44px;
  display: flex;
  align-items: center;
  color: #fff;
  background:
    radial-gradient(
      circle at 78% 105%,
      rgba(255, 170, 60, 0.95) 0%,
      rgba(236, 72, 153, 0.55) 18%,
      transparent 42%
    ),
    radial-gradient(circle at 15% 0%, rgba(147, 51, 234, 0.6) 0%, transparent 45%),
    linear-gradient(115deg, #1e0b4b 0%, #3b0f7a 40%, #6d28d9 72%, #a21caf 100%);

  @media (max-width: 768px) {
    padding: 28px 20px;
    min-height: 200px;
  }
`;

export const HeroMountains = styled.svg`
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  width: 100%;
  height: 90px;
  pointer-events: none;
`;

export const HeroContent = styled.div`
  position: relative;
  z-index: 1;
  max-width: 560px;
  padding-left: 18px;
  border-left: 5px solid #facc15;
`;

export const HeroTitle = styled.h1`
  margin: 0;
  color: #fff;
  font-size: 34px;
  line-height: 1.15;
  font-weight: 800;
  letter-spacing: -0.5px;

  @media (max-width: 768px) {
    font-size: 26px;
  }
`;

export const HeroTagline = styled.div`
  margin-top: 10px;
  display: flex;
  align-items: center;
  gap: 14px;
  font-size: 15px;
  font-weight: 700;
  letter-spacing: 4px;
  color: #ede9fe;

  span.sep {
    width: 2px;
    height: 16px;
    background: #facc15;
  }
`;

export const HeroDescription = styled.p`
  margin: 16px 0 0;
  font-size: 14px;
  font-style: italic;
  line-height: 1.6;
  color: rgba(255, 255, 255, 0.82);
`;

export const HeroOrbit = styled.div`
  position: absolute;
  right: 40px;
  top: 28px;
  width: 360px;
  height: 150px;
  z-index: 1;

  @media (max-width: 1024px) {
    display: none;
  }
`;

export const OrbitPath = styled.svg`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
`;

export const OrbitIcon = styled.div<{ $x: number; $y: number; $delay: number }>`
  position: absolute;
  left: ${({ $x }) => $x}%;
  top: ${({ $y }) => $y}%;
  width: 44px;
  height: 44px;
  margin: -22px 0 0 -22px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  background: rgba(255, 255, 255, 0.12);
  border: 1.5px solid rgba(255, 255, 255, 0.55);
  backdrop-filter: blur(4px);
  box-shadow: 0 0 18px rgba(196, 181, 253, 0.45);
  animation: ${floatY} 4s ease-in-out infinite;
  animation-delay: ${({ $delay }) => $delay}s;
`;

/* ---------- Section header / toolbar ---------- */

export const SectionHeader = styled.div`
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
`;

export const SectionTitleBlock = styled.div`
  display: flex;
  flex-direction: column;
  gap: 4px;
`;

export const SectionEyebrow = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 1.5px;
  text-transform: uppercase;
  color: ${({ theme }) => theme.colors.primary};
`;

export const LiveDot = styled.span`
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #ef4444;
  box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.2);
`;

export const SectionTitle = styled.h2`
  margin: 0;
  font-size: 22px;
  font-weight: 700;
  color: ${({ theme }) => theme.colors.text};
`;

export const SectionSubtitle = styled.p`
  margin: 0;
  font-size: ${({ theme }) => theme.fontSize.base};
  color: ${({ theme }) => theme.colors.textSecondary};
`;

export const Toolbar = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;

  > div:first-child {
    width: 280px;
  }

  @media (max-width: 640px) {
    width: 100%;
    flex-wrap: wrap;
    > div:first-child {
      width: 100%;
    }
  }
`;

/* ---------- Featured story ---------- */

export const FeaturedCard = styled.article`
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
  background: ${({ theme }) => theme.colors.surface};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: 8px;
  overflow: hidden;
  animation: ${fadeUp} 0.4s ease both;
  transition: box-shadow 0.2s ease;

  &:hover {
    box-shadow: 0 12px 32px rgba(76, 29, 149, 0.12);
  }

  &:hover img {
    transform: scale(1.04);
  }

  &:hover [data-admin-actions] {
    opacity: 1;
  }

  @media (max-width: 900px) {
    grid-template-columns: 1fr;
  }
`;

export const FeaturedImageWrap = styled.div`
  position: relative;
  min-height: 280px;
  overflow: hidden;
  background: ${({ theme }) => theme.colors.primaryLight};

  img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform 0.5s ease;
  }
`;

export const FeaturedBody = styled.div`
  padding: 32px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  justify-content: center;
`;

export const FeaturedHeading = styled.h3`
  margin: 0;
  font-size: 24px;
  line-height: 1.3;
  font-weight: 700;
  color: ${({ theme }) => theme.colors.text};
`;

const clamp = (lines: number) => css`
  display: -webkit-box;
  -webkit-line-clamp: ${lines};
  -webkit-box-orient: vertical;
  overflow: hidden;
`;

export const FeaturedDescription = styled.p`
  margin: 0;
  font-size: 15px;
  line-height: 1.65;
  color: ${({ theme }) => theme.colors.textSecondary};
  ${clamp(4)}
`;

export const PillRow = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
`;

export const LatestPill = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 10px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.8px;
  text-transform: uppercase;
  color: #92400e;
  background: #fef3c7;
  border-radius: 999px;
`;

export const KindBadge = styled.span`
  position: absolute;
  top: 12px;
  left: 12px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  font-size: 11px;
  font-weight: 700;
  color: #fff;
  background: rgba(17, 12, 40, 0.65);
  backdrop-filter: blur(4px);
  border-radius: 999px;
`;

export const DateText = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.6px;
  text-transform: uppercase;
  color: ${({ theme }) => theme.colors.textMuted};
`;

export const CtaButton = styled.button`
  align-self: flex-start;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 9px 18px;
  border: none;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 600;
  color: #fff;
  background: linear-gradient(90deg, #5b21b6, #7c3aed);
  cursor: pointer;
  transition:
    transform 0.15s ease,
    box-shadow 0.15s ease;

  svg:last-child {
    transition: transform 0.15s ease;
  }

  &:hover {
    box-shadow: 0 6px 16px rgba(91, 33, 182, 0.35);
  }

  &:hover svg:last-child {
    transform: translateX(3px);
  }
`;

/* ---------- News list (search-result style) ---------- */

export const ListHeading = styled.h4`
  margin: 4px 0 0;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 1px;
  text-transform: uppercase;
  color: ${({ theme }) => theme.colors.textMuted};
`;

export const NewsList = styled.div`
  display: flex;
  flex-direction: column;
  background: ${({ theme }) => theme.colors.surface};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: 8px;
  overflow: hidden;
`;

export const NewsRow = styled.article<{ $index: number }>`
  position: relative;
  display: grid;
  grid-template-columns: 200px minmax(0, 1fr);
  gap: 22px;
  padding: 20px;
  cursor: pointer;
  animation: ${fadeUp} 0.4s ease both;
  animation-delay: ${({ $index }) => 0.05 * $index}s;
  transition: background-color 0.15s ease;

  & + & {
    border-top: 1px solid ${({ theme }) => theme.colors.border};
  }

  &:hover {
    background: ${({ theme }) => theme.colors.surfaceHover};
  }

  &:hover img {
    transform: scale(1.06);
  }

  &:hover [data-admin-actions] {
    opacity: 1;
  }

  @media (max-width: 640px) {
    grid-template-columns: 1fr;
  }
`;

export const RowImageWrap = styled.div`
  position: relative;
  height: 124px;
  border-radius: 6px;
  overflow: hidden;
  background: ${({ theme }) => theme.colors.primaryLight};

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform 0.4s ease;
  }
`;

export const RowBody = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
`;

export const RowHeading = styled.h3`
  margin: 0;
  padding-left: 12px;
  border-left: 3px solid ${({ theme }) => theme.colors.primary};
  font-size: 17px;
  line-height: 1.35;
  font-weight: 700;
  color: ${({ theme }) => theme.colors.text};
`;

export const RowDescription = styled.p`
  margin: 0;
  font-size: 14px;
  line-height: 1.6;
  color: ${({ theme }) => theme.colors.textSecondary};
  ${clamp(2)}
`;

export const RowFooter = styled.div`
  display: flex;
  align-items: center;
  gap: 14px;
  flex-wrap: wrap;
`;

export const HostText = styled.span`
  font-size: 12px;
  color: ${({ theme }) => theme.colors.textMuted};
`;

export const AdminActions = styled.div`
  position: absolute;
  top: 16px;
  right: 16px;
  opacity: 0;
  transition: opacity 0.15s ease;
`;

export const IconButton = styled.button`
  width: 32px;
  height: 32px;
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: 4px;
  background: ${({ theme }) => theme.colors.surface};
  color: ${({ theme }) => theme.colors.danger};
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;

  &:hover {
    border-color: ${({ theme }) => theme.colors.danger};
  }
`;
