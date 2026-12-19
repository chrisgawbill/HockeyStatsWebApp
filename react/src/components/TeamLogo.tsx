import type { League } from '@/config/league';
import { getTeamLogoUrl } from '@/domain/teamLogo';
import { useTheme } from '@/hooks/ThemeContext';

export interface TeamLogoProps {
  triCode: string;
  league?: League;
  className?: string;
}

/** A team's logo (NHL by default), drawn for the current theme. Decorative: pair it with the team's name. */
export default function TeamLogo({
  triCode,
  league = 'nhl',
  className,
}: TeamLogoProps) {
  const { theme } = useTheme();
  return (
    <img
      className={className}
      src={getTeamLogoUrl(triCode, theme, league)}
      alt=""
    />
  );
}
