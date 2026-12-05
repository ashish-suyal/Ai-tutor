export function OutcomeBadge({ outcome }) {
  if (outcome === 'Demonstrated Understanding') {
    return (
      <span
        className="inline-flex items-center rounded-full border border-[var(--border-color)] px-3 py-0.5 text-xs font-bold"
        style={{
          backgroundColor: 'var(--badge-verified-bg)',
          color: 'var(--badge-verified-text)'
        }}
      >
        Demonstrated Understanding
      </span>
    );
  }
  if (outcome === 'Developing') {
    return (
      <span
        className="inline-flex items-center rounded-full border border-[var(--border-color)] px-3 py-0.5 text-xs font-bold"
        style={{
          backgroundColor: 'var(--badge-hint-bg)',
          color: 'var(--badge-hint-text)'
        }}
      >
        Developing
      </span>
    );
  }
  return (
    <span
      className="inline-flex items-center rounded-full border border-[var(--border-color)] px-3 py-0.5 text-xs font-bold"
      style={{
        backgroundColor: 'var(--badge-slate-bg)',
        color: 'var(--badge-slate-text)'
      }}
    >
      Getting Started
    </span>
  );
}

export function ActionBadge({ action, hasMisconception = false }) {
  switch (action) {
    case 'hint_1':
      return (
        <span className="inline-flex items-center gap-1.5">
          {hasMisconception && (
            <span
              className="inline-flex items-center rounded-full border border-[var(--border-color)] px-2.5 py-0.5 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--badge-coral-bg)',
                color: 'var(--badge-coral-text)'
              }}
            >
              Misconception
            </span>
          )}
          <span
            className="inline-flex items-center rounded-full border border-[var(--border-color)] px-2.5 py-0.5 text-xs font-semibold"
            style={{
              backgroundColor: 'var(--badge-hint-bg)',
              color: 'var(--badge-hint-text)'
            }}
          >
            Hint 1/2
          </span>
        </span>
      );
    case 'hint_2':
      return (
        <span className="inline-flex items-center gap-1.5">
          {hasMisconception && (
            <span
              className="inline-flex items-center rounded-full border border-[var(--border-color)] px-2.5 py-0.5 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--badge-coral-bg)',
                color: 'var(--badge-coral-text)'
              }}
            >
              Misconception
            </span>
          )}
          <span
            className="inline-flex items-center rounded-full border border-[var(--border-color)] px-2.5 py-0.5 text-xs font-semibold"
            style={{
              backgroundColor: 'var(--badge-hint-bg)',
              color: 'var(--badge-hint-text)'
            }}
          >
            Hint 2/2
          </span>
        </span>
      );
    case 'clarify':
      return (
        <span
          className="inline-flex items-center rounded-full border border-[var(--border-color)] px-2.5 py-0.5 text-xs font-semibold"
          style={{
            backgroundColor: 'var(--badge-slate-bg)',
            color: 'var(--badge-slate-text)'
          }}
        >
          Clarification
        </span>
      );
    case 'redirect':
      return (
        <span
          className="inline-flex items-center rounded-full border border-[var(--border-color)] px-2.5 py-0.5 text-xs font-semibold"
          style={{
            backgroundColor: 'var(--badge-slate-bg)',
            color: 'var(--badge-slate-text)'
          }}
        >
          Redirect
        </span>
      );
    case 'complete_success':
      return (
        <span
          className="inline-flex items-center rounded-full border border-[var(--border-color)] px-2.5 py-0.5 text-xs font-semibold"
          style={{
            backgroundColor: 'var(--badge-verified-bg)',
            color: 'var(--badge-verified-text)'
          }}
        >
          Verified
        </span>
      );
    case 'reveal_solution':
      return (
        <span
          className="inline-flex items-center rounded-full border border-[var(--border-color)] px-2.5 py-0.5 text-xs font-semibold"
          style={{
            backgroundColor: 'var(--accent-bg)',
            color: 'var(--accent-text)'
          }}
        >
          Worked Solution
        </span>
      );
    default:
      return null;
  }
}
