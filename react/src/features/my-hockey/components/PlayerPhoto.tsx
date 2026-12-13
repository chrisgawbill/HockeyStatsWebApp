import { useState } from 'react';
import { DEFAULT_HEADSHOT_URL } from '@/lib/playerHeadshot';
import styles from '@/features/my-hockey/components/FavoriteTeamCard.module.css';

/** A card row's player photo, or the NHL's default mug when it is missing or fails. */
export default function PlayerPhoto({ headshot }: { headshot: string | null }) {
  const [hasFailed, setHasFailed] = useState(false);
  return (
    <img
      className={styles.prospectHeadshot}
      src={headshot && !hasFailed ? headshot : DEFAULT_HEADSHOT_URL}
      alt=""
      loading="lazy"
      onError={() => setHasFailed(true)}
    />
  );
}
