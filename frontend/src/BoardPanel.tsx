import {Group} from './types';
import {GroupPanel} from './GroupPanel';

export function BoardPanel({
  report,
  selected,
  setSelected,
  editable,
  exportReport,
}: {
  report: { groups: Group[]; summary: any };
  selected: Group | null;
  setSelected: (g: Group | null) => void;
  editable: boolean;
  exportReport: (format: string) => void;
}) {
  return (
    <section className="panel">
      <div className="section-head">
        <h2>Prioritized failures</h2>
      </div>
      {report.groups.length === 0 ? (
        <p>No failure groups</p>
      ) : (
        <ul>
          {report.groups.map((group) => (
            <li
              key={group.id}
              onClick={() => setSelected(group)}
              className={selected?.id === group.id ? 'active' : ''}
            >
              <span>{group.job}</span>
              {group.test && <span>{` / ${group.test}`}</span>}
            </li>
          ))}
        </ul>
      )}
      {selected && (
        <GroupPanel
          group={selected}
          editable={editable}
          onSaved={() => setSelected(null)}
          onClose={() => setSelected(null)}
        />
      )}
    </section>
  );
}
