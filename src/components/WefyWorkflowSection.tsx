import { Bell, Terminal, Workflow } from 'lucide-react';
import { WEFY_WORKFLOW } from '../data/content';
import { useLanguage } from '../hooks/useLanguage';
import { assetUrl } from '../utils/assetUrl';

type AgentId = (typeof WEFY_WORKFLOW.agents)[number]['id'];

const AGENT_AVATARS: Record<AgentId, { src: string; tone: 'dark' | 'light'; alt: { en: string; vi: string } }> = {
  wefy: {
    src: assetUrl('assets/images/agents/avatar-wefy.png'),
    tone: 'dark',
    alt: { en: 'Wefy Core avatar: robot wearing a headset and a red cap', vi: 'Avatar Wefy Core: robot đeo tai nghe và mũ đỏ' },
  },
  dot: {
    src: assetUrl('assets/images/agents/avatar-codex.png'),
    tone: 'light',
    alt: { en: 'Codex avatar: purple cloud with a terminal prompt', vi: 'Avatar Codex: đám mây tím với dấu nhắc terminal' },
  },
  claude: {
    src: assetUrl('assets/images/agents/avatar-claude.png'),
    tone: 'light',
    alt: { en: 'Claude avatar: red-orange voxel alien', vi: 'Avatar Claude: sinh vật voxel đỏ-cam' },
  },
  grok: {
    src: assetUrl('assets/images/agents/avatar-grok.png'),
    tone: 'dark',
    alt: { en: 'Grok avatar: white sphere with black eyes', vi: 'Avatar Grok: hình cầu trắng với mắt đen' },
  },
  antigravity: {
    src: assetUrl('assets/images/agents/avatar-antigravity.png'),
    tone: 'dark',
    alt: { en: 'Antigravity avatar: rainbow A logo', vi: 'Avatar Antigravity: logo chữ A cầu vồng' },
  },
};

function AgentAvatar({ id, size }: { id: AgentId; size: number }) {
  const { lang } = useLanguage();
  const avatar = AGENT_AVATARS[id];
  return (
    <img
      src={avatar.src}
      alt={avatar.alt[lang]}
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      className={`wefy-avatar wefy-avatar--${avatar.tone}`}
    />
  );
}

export function WefyWorkflowSection() {
  const { lang } = useLanguage();
  const [hub, dot, claude, grok, antigravity] = WEFY_WORKFLOW.agents;

  return (
    <section className="wefy-workflow" aria-labelledby="wefy-workflow-heading">
      <div className="wefy-header">
        <div className="wefy-header__copy">
          <p className="wefy-eyebrow mono">{WEFY_WORKFLOW.eyebrow[lang]}</p>
          <h3 id="wefy-workflow-heading" className="editorial-section-title">
            <strong>{WEFY_WORKFLOW.headingBold[lang]}</strong>{' '}
            <span className="editorial-serif">{WEFY_WORKFLOW.headingSerif[lang]}</span>
          </h3>
          <p className="wefy-subtitle">{WEFY_WORKFLOW.subtitle[lang]}</p>
        </div>

        <div className="wefy-identity-card">
          <div className="wefy-panda-avatar">
            <img
              src={WEFY_WORKFLOW.avatar}
              alt={WEFY_WORKFLOW.avatarAlt[lang]}
              width={72}
              height={72}
              loading="lazy"
            />
          </div>
          <div className="wefy-identity-meta">
            <strong className="wefy-identity-name">{WEFY_WORKFLOW.identityName}</strong>
            <span className="wefy-identity-role">{WEFY_WORKFLOW.identityRole[lang]}</span>
          </div>
        </div>
      </div>

      <div className="wefy-stats-strip">
        {WEFY_WORKFLOW.highlights.map((item) => (
          <div key={item.value} className="wefy-stat">
            <div className="wefy-stat__head">
              <strong className="tabular">{item.value}</strong>
              {'badge' in item && item.badge && (
                <span className="wefy-stat__badge">{item.badge[lang]}</span>
              )}
            </div>
            <span className="wefy-stat__label">{item.label[lang]}</span>
          </div>
        ))}
      </div>
      <p className="wefy-disclaimer">{WEFY_WORKFLOW.disclaimer[lang]}</p>

      <p className="wefy-overview">
        <strong>{WEFY_WORKFLOW.overviewLabel[lang]}: </strong>
        {WEFY_WORKFLOW.overview[lang]}
      </p>

      <div className="wefy-table-card">
        <div className="wefy-table-head">
          <h4>{WEFY_WORKFLOW.comparisonTitle[lang]}</h4>
        </div>
        <div className="wefy-table-scroll">
          <table className="wefy-table">
            <thead>
              <tr>
                <th scope="col">{WEFY_WORKFLOW.comparisonHeaders.task[lang]}</th>
                <th scope="col">{WEFY_WORKFLOW.comparisonHeaders.manual[lang]}</th>
                <th scope="col">{WEFY_WORKFLOW.comparisonHeaders.wefy[lang]}</th>
              </tr>
            </thead>
            <tbody>
              {WEFY_WORKFLOW.comparisonRows.map((row) => (
                <tr key={row.task.en}>
                  <td data-label={WEFY_WORKFLOW.comparisonHeaders.task[lang]} className="wefy-cell-key">
                    {row.task[lang]}
                  </td>
                  <td data-label={WEFY_WORKFLOW.comparisonHeaders.manual[lang]} className="wefy-cell-muted">
                    {row.manual[lang]}
                  </td>
                  <td data-label={WEFY_WORKFLOW.comparisonHeaders.wefy[lang]} className="wefy-cell-accent">
                    {row.wefy[lang]}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="wefy-grid-two">
        {/* Panel 01: Crisp Hub-and-Spoke Diagram */}
        <article className="wefy-panel">
          <header className="wefy-panel__head">
            <span className="wefy-panel__index mono">01</span>
            <div>
              <h4>{WEFY_WORKFLOW.diagramTitle[lang]}</h4>
              <p>{WEFY_WORKFLOW.diagramDesc[lang]}</p>
            </div>
          </header>

          <div className="wefy-hub-diagram" role="img" aria-label={WEFY_WORKFLOW.diagramCaption[lang]}>
            <svg
              className="wefy-hub-lines"
              viewBox="0 0 440 240"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <defs>
                <marker
                  id="wefyArrow"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#0a4595" fillOpacity="0.45" />
                </marker>
              </defs>
              <line x1="220" y1="120" x2="108" y2="56" stroke="#0a4595" strokeOpacity="0.32" strokeWidth="1.5" markerEnd="url(#wefyArrow)" />
              <line x1="220" y1="120" x2="332" y2="56" stroke="#0a4595" strokeOpacity="0.32" strokeWidth="1.5" markerEnd="url(#wefyArrow)" />
              <line x1="220" y1="120" x2="108" y2="184" stroke="#0a4595" strokeOpacity="0.32" strokeWidth="1.5" markerEnd="url(#wefyArrow)" />
              <line x1="220" y1="120" x2="332" y2="184" stroke="#0a4595" strokeOpacity="0.32" strokeWidth="1.5" markerEnd="url(#wefyArrow)" />
            </svg>

            <div className="wefy-hub-node wefy-hub-node--tl">
              <span className="wefy-node-icon"><AgentAvatar id={dot.id} size={40} /></span>
              <div>
                <strong>{dot.name}</strong>
                <span>{dot.domain[lang]}</span>
              </div>
            </div>

            <div className="wefy-hub-node wefy-hub-node--tr">
              <span className="wefy-node-icon"><AgentAvatar id={claude.id} size={40} /></span>
              <div>
                <strong>{claude.name}</strong>
                <span>{claude.domain[lang]}</span>
              </div>
            </div>

            <div className="wefy-hub-core">
              <span className="wefy-hub-core__icon"><AgentAvatar id={hub.id} size={56} /></span>
              <strong>{hub.name}</strong>
              <span>{hub.domain[lang]}</span>
            </div>

            <div className="wefy-hub-node wefy-hub-node--bl">
              <span className="wefy-node-icon"><AgentAvatar id={antigravity.id} size={40} /></span>
              <div>
                <strong>{antigravity.name}</strong>
                <span>{antigravity.domain[lang]}</span>
              </div>
            </div>

            <div className="wefy-hub-node wefy-hub-node--br">
              <span className="wefy-node-icon"><AgentAvatar id={grok.id} size={40} /></span>
              <div>
                <strong>{grok.name}</strong>
                <span>{grok.domain[lang]}</span>
              </div>
            </div>
          </div>

          <p className="wefy-caption">{WEFY_WORKFLOW.diagramCaption[lang]}</p>
        </article>

        {/* Panel 02: 3-step execution flow + 5-row role table */}
        <article className="wefy-panel">
          <header className="wefy-panel__head">
            <span className="wefy-panel__index mono">02</span>
            <div>
              <h4>{WEFY_WORKFLOW.flowTitle[lang]}</h4>
              <p>{WEFY_WORKFLOW.flowDesc[lang]}</p>
            </div>
          </header>

          <ol className="wefy-flow-list">
            {WEFY_WORKFLOW.flowSteps.map((s) => (
              <li key={s.step} className={`wefy-flow-item wefy-flow-item--${s.tone}`}>
                <span className="wefy-flow-icon" aria-hidden="true">
                  {s.tone === 'neutral' ? (
                    <Terminal size={15} strokeWidth={1.5} />
                  ) : s.tone === 'accent' ? (
                    <Workflow size={15} strokeWidth={1.5} />
                  ) : (
                    <Bell size={15} strokeWidth={1.5} />
                  )}
                </span>
                <div className="wefy-flow-copy">
                  <span className="wefy-flow-actor mono">{s.actor[lang]}</span>
                  <p>{s.message[lang]}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="wefy-caption">{WEFY_WORKFLOW.flowCaption[lang]}</p>

          <div className="wefy-roles-wrap">
            <h5 className="wefy-roles-title">{WEFY_WORKFLOW.rolesTitle[lang]}</h5>
            <table className="wefy-table wefy-table--compact">
              <thead>
                <tr>
                  <th scope="col">{WEFY_WORKFLOW.rolesHeaders.agent[lang]}</th>
                  <th scope="col">{WEFY_WORKFLOW.rolesHeaders.scope[lang]}</th>
                </tr>
              </thead>
              <tbody>
                {WEFY_WORKFLOW.agents.map((agent) => (
                  <tr key={agent.id}>
                    <td data-label={WEFY_WORKFLOW.rolesHeaders.agent[lang]} className="wefy-cell-key">
                      <span className="wefy-agent-cell">
                        <AgentAvatar id={agent.id} size={24} />
                        <span>{agent.name}</span>
                      </span>
                    </td>
                    <td data-label={WEFY_WORKFLOW.rolesHeaders.scope[lang]} className="wefy-cell-muted">
                      {agent.scope[lang]}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>
      </div>
    </section>
  );
}
