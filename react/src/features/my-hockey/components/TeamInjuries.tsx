import {
  WhosBackList,
  WhosBackRowItem,
  type WhosBackRow,
} from '@/components/WhosBack';
import CardMoreRows from '@/features/my-hockey/components/CardMoreRows';
import CardSection from '@/features/my-hockey/components/CardSection';

/** How many injured players the card lists before "+N more injured". */
const CARD_INJURY_ROWS = 3;

/**
 * The favorite team card's "Injuries" section: the team's injured players,
 * soonest back first, three of them, with "+N more injured" opening the rest
 * in place like the card's other sections. `app/` loads the rows and shows
 * nothing while loading or when the injury source is down.
 */
export interface TeamInjuriesProps {
  rows: WhosBackRow[];
  /** "Updated Dec 12", or null when the source gives no time. */
  updatedLabel: string | null;
}

export default function TeamInjuries({
  rows,
  updatedLabel,
}: TeamInjuriesProps) {
  const moreRows = rows.slice(CARD_INJURY_ROWS);
  return (
    <CardSection title="Injuries" updatedLabel={updatedLabel}>
      <WhosBackList rows={rows.slice(0, CARD_INJURY_ROWS)} />
      <CardMoreRows
        items={moreRows}
        shownCount={CARD_INJURY_ROWS}
        moreLabel={`+${moreRows.length} more injured`}
        getKey={(row) => row.key}
        renderItem={(row) => <WhosBackRowItem row={row} />}
        isNumbered={false}
      />
    </CardSection>
  );
}
