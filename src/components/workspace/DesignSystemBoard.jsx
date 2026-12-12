import { useState } from 'react';

function contrastText(hex) {
  if (!hex || !hex.startsWith('#') || hex.length < 7) return '#ffffff';
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62 ? '#0f172a' : '#ffffff';
}

export default function DesignSystemBoard({ design }) {
  const [tab, setTab] = useState('Overview');
  const [copiedKey, setCopiedKey] = useState('');

  if (!design) return null;

  const { palette, fonts, brandName, aesthetic } = design;

  const copyHex = (key, hex, e) => {
    e.stopPropagation();
    navigator.clipboard?.writeText(hex).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((prev) => (prev === key ? '' : prev)), 1200);
  };

  const swatches = [
    { key: 'primary', label: 'Primary', hex: palette.primary },
    { key: 'primaryContainer', label: 'Primary Container', hex: palette.primaryContainer },
    { key: 'secondary', label: 'Secondary', hex: palette.secondary },
    { key: 'secondaryContainer', label: 'Secondary Container', hex: palette.secondaryContainer },
    { key: 'tertiary', label: 'Tertiary', hex: palette.tertiary },
    { key: 'tertiaryContainer', label: 'Tertiary Container', hex: palette.tertiaryContainer },
    { key: 'surface', label: 'Surface', hex: palette.surface },
    { key: 'outline', label: 'Outline', hex: palette.outline },
    { key: 'success', label: 'Success', hex: palette.success },
    { key: 'error', label: 'Error', hex: palette.error },
    { key: 'canvasDark', label: 'Canvas Dark', hex: palette.canvasDark },
    { key: 'background', label: 'Background', hex: palette.background },
  ];

  const heroTokens = [
    { key: 'primary', title: 'Primary', hex: palette.primary, h: 66 },
    { key: 'secondary', title: 'Secondary', hex: palette.secondary, h: 50 },
    { key: 'tertiary', title: 'Tertiary', hex: palette.tertiary, h: 50 },
    { key: 'surface', title: 'Surface', hex: palette.surface, h: 46 },
  ];

  return (
    <div className="ds-board">
      <div className="ds-board__top">
        <div className="ds-board__identity">
          <span className="ds-board__dot" style={{ background: palette.primary }} />
          <span className="ds-board__brand">{brandName}</span>
          <span className="ds-board__sep">·</span>
          <span className="ds-board__sub">{aesthetic}</span>
        </div>
        <div className="ds-board__tabs">
          {['Overview', 'Colors', 'Fonts', 'UI Kit'].map((item) => (
            <button
              key={item}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setTab(item);
              }}
              className={`ds-tab ${tab === item ? 'is-active' : ''}`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {(tab === 'Overview' || tab === 'Fonts' || tab === 'UI Kit') && (
        <div className="ds-bento">
          {tab === 'Overview' && (
            <div className="ds-role-stack">
              {heroTokens.map((item) => (
                <div
                  key={item.key}
                  className="ds-role-card"
                  style={{
                    background: item.hex,
                    color: contrastText(item.hex),
                    minHeight: item.h,
                    border: '1px solid rgba(15, 23, 42, 0.08)',
                  }}
                  onClick={(e) => copyHex(item.key, item.hex, e)}
                  title="Click to copy hex"
                >
                  <div className="ds-role-card__title">{item.title}</div>
                  <div className="ds-role-card__meta">
                    <span>{copiedKey === item.key ? 'Copied' : item.hex}</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {(tab === 'Overview' || tab === 'Fonts') && (
            <div className="ds-font-stack">
              <div className="ds-font-card">
                <div className="ds-font-card__meta">
                  <span className="ds-font-card__tag">Display 01</span>
                  <span className="ds-font-card__name">{fonts.display.name}</span>
                </div>
                <div
                  className="ds-font-card__specimen"
                  style={{
                    fontFamily: `"${fonts.display.name}", sans-serif`,
                    fontWeight: Number(fonts.display.weight) || 700,
                    color: '#111827',
                  }}
                >
                  Aa
                </div>
              </div>

              <div className="ds-font-card">
                <div className="ds-font-card__meta">
                  <span className="ds-font-card__tag">Body 01</span>
                  <span className="ds-font-card__name">{fonts.body.name}</span>
                </div>
                <div
                  className="ds-font-card__specimen"
                  style={{
                    fontFamily: `"${fonts.body.name}", sans-serif`,
                    fontWeight: Number(fonts.body.weight) || 400,
                    color: '#334155',
                  }}
                >
                  Aa
                </div>
              </div>

              <div className="ds-font-card">
                <div className="ds-font-card__meta">
                  <span className="ds-font-card__tag">Code 01</span>
                  <span className="ds-font-card__name">{fonts.code.name}</span>
                </div>
                <div
                  className="ds-font-card__specimen"
                  style={{
                    fontFamily: `"${fonts.code.name}", monospace`,
                    fontWeight: Number(fonts.code.weight) || 500,
                    color: '#475569',
                  }}
                >
                  Aa
                </div>
              </div>
            </div>
          )}

          {(tab === 'Overview' || tab === 'UI Kit') && (
            <div className="ds-kit-stack">
              <div className="ds-kit-card">
                <span className="ds-kit-label">Button</span>
                <div className="ds-kit-btn-row">
                  <span
                    className="ds-kit-btn"
                    style={{
                      background: palette.primary,
                      color: contrastText(palette.primary),
                      fontFamily: `"${fonts.body.name}", sans-serif`,
                    }}
                  >
                    Primary
                  </span>
                  <span
                    className="ds-kit-btn ds-kit-btn--ghost"
                    style={{
                      borderColor: palette.outline,
                      color: '#334155',
                      fontFamily: `"${fonts.body.name}", sans-serif`,
                    }}
                  >
                    Ghost
                  </span>
                </div>
              </div>

              <div className="ds-kit-card">
                <span className="ds-kit-label">Card</span>
                <div
                  className="ds-kit-mini-card"
                  style={{
                    borderColor: `${palette.outline}40`,
                    fontFamily: `"${fonts.body.name}", sans-serif`,
                  }}
                >
                  <strong style={{ fontFamily: `"${fonts.display.name}", sans-serif` }}>
                    {brandName}
                  </strong>
                  <span>{fonts.display.name} / {fonts.body.name}</span>
                </div>
              </div>

              <div className="ds-kit-card">
                <span className="ds-kit-label">Input Field</span>
                <div
                  className="ds-kit-input"
                  style={{
                    borderColor: `${palette.primary}66`,
                    fontFamily: `"${fonts.body.name}", sans-serif`,
                  }}
                >
                  <span>Email address</span>
                  <span className="ds-kit-caret" style={{ background: palette.primary }} />
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {(tab === 'Overview' || tab === 'Colors') && (
        <div className="ds-palette-section">
          <div className="ds-section-header">
            <span className="ds-section-dot" style={{ background: palette.primary }} />
            <span>Color</span>
          </div>
          <div className="ds-swatch-grid">
            {swatches.map((swatch) => (
              <button
                key={swatch.key}
                type="button"
                className="ds-swatch-item"
                onClick={(e) => copyHex(swatch.key, swatch.hex, e)}
                title={`${swatch.label}: ${swatch.hex}`}
              >
                <div
                  className="ds-swatch-chip"
                  style={{
                    background: swatch.hex,
                    border: '1px solid rgba(15,23,42,0.08)',
                  }}
                >
                  {copiedKey === swatch.key && (
                    <span className="ds-swatch-copied" style={{ color: contrastText(swatch.hex) }}>
                      Copied
                    </span>
                  )}
                </div>
                <span className="ds-swatch-name">{swatch.label}</span>
                <span className="ds-swatch-hex">{swatch.hex}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
