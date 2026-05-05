import React, { useState } from 'react';
import { FileText, FileCode2, Table2, Download, Maximize2, X, Lock, Unlock } from 'lucide-react';
import { API_BASE } from '../config';
import type { LucideIcon } from 'lucide-react';
import Button from './Button';
import './ReportViewer.css';

interface ClaimChartReference {
  ref_id: string;
  mapping: string;
  priority_date?: string;
  publication_date?: string;
  title?: string;
}

interface ClaimChartLimitation {
  limitation: string;
  references?: ClaimChartReference[];
}

interface ClaimChartEntry {
  claim_number: string;
  limitations?: ClaimChartLimitation[];
}

interface Section102Candidate {
  reference_number: string;
  title: string;
  applicable_claims?: string[];
  key_mapping: string;
  priority_date?: string;
  publication_date?: string;
  relevant_excerpt?: string;
  url?: string;
}

interface Section103Candidate {
  references?: string[];
  reference_priority_dates?: Record<string, string>;
  combination_rationale: string;
  applicable_claims?: string[];
  key_mapping?: string;
}

interface Report {
  key_findings?: {
    priority_date?: string;
    patent_summary?: string;
    claim_buckets_summary?: string;
    strongest_invalidity_paths?: string;
  };
  claim_buckets?: { name: string; description: string; related_claims?: string[] }[];
  search_log?: {
    keywords_synonyms?: string[];
    cpc_ipc_classes?: string[];
    assignee_inventor_searches?: string[];
    citation_chaining?: string;
    best_hit_queries?: { target: string; query: string; result_count: number }[];
  };
  claim_chart?: ClaimChartEntry[];
  section_102_candidates?: Section102Candidate[];
  section_103_candidates?: Section103Candidate[];
}

interface PatentMetadata {
  patent_number?: string;
}

interface ReportViewerProps {
  report?: Report | null;
  strategy?: unknown;
  metadata?: PatentMetadata | null;
  sessionId?: string | null;
  loading: boolean;
}

function SkeletonBlock() {
  return (
    <div className="report-section">
      <div className="skeleton report-section__skeleton-line" />
      <div className="skeleton report-section__skeleton-line" />
      <div className="skeleton report-section__skeleton-line report-section__skeleton-line--short" />
    </div>
  );
}

function Section({ title, children, loading }: { title: string; children: React.ReactNode; loading?: boolean }) {
  if (loading) return <SkeletonBlock />;
  return (
    <div className="report-section">
      <h3 className="report-section__title">{title}</h3>
      {children}
    </div>
  );
}

function FileCard({ name, icon: Icon, onClick }: { name: string; icon: LucideIcon; onClick: () => void }) {
  const iconVariant = /\.(csv|xlsx)$/i.test(name)
    ? 'spreadsheet'
    : /\.pdf$/i.test(name)
      ? 'pdf'
      : 'document';
  return (
    <button onClick={onClick} className="file-card">
      <div className={`file-card__icon file-card__icon--${iconVariant}`}>
        <Icon size={16} />
      </div>
      <span className="file-card__name">{name}</span>
      <Download size={14} className="file-card__download" />
    </button>
  );
}

function ClaimChartTable({
  claimChart,
  className = '',
  columnsLocked,
  onToggleColumnsLocked,
}: {
  claimChart?: ClaimChartEntry[];
  className?: string;
  columnsLocked: boolean;
  onToggleColumnsLocked: () => void;
}) {
  const refs = getRefColumns(claimChart);
  const priorityDates = getRefPriorityDates(claimChart);
  const LockIcon = columnsLocked ? Lock : Unlock;

  return (
    <div className={`report-viewer__claim-chart-scroll${className ? ` ${className}` : ''}`}>
      <table className={`report-viewer__table${columnsLocked ? ' report-viewer__table--columns-locked' : ''}`}>
        <thead>
          <tr>
            <th>Claim</th>
            <th>
              <span className="report-viewer__table-lock-header">
                <span>Limitations</span>
                <button
                  type="button"
                  className="report-viewer__table-lock-btn"
                  aria-label={columnsLocked ? 'Unlock claim and limitations columns' : 'Lock claim and limitations columns'}
                  aria-pressed={columnsLocked}
                  onClick={onToggleColumnsLocked}
                >
                  <LockIcon size={14} />
                </button>
              </span>
            </th>
            {refs.map((ref, i) => (
              <th key={i}>Ref {i + 1}: {ref}</th>
            ))}
          </tr>
          <tr className="report-viewer__table-priority-row">
            <th aria-hidden="true"></th>
            <th scope="row" className="report-viewer__table-priority-label">Priority Date</th>
            {refs.map((ref, i) => (
              <th key={i} scope="col" className="report-viewer__table-priority-cell">
                {priorityDates[ref] || '—'}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {(claimChart || []).map((claim) =>
            (claim.limitations || []).map((lim, j) => (
              <tr key={`${claim.claim_number}-${j}`}>
                <td className="report-viewer__table-claim">{j === 0 ? claim.claim_number : ''}</td>
                <td>{lim.limitation}</td>
                {refs.map((refId, ri) => {
                  const match = (lim.references || []).find(r => r.ref_id === refId);
                  const mapping = match?.mapping || 'No';
                  const isYes = mapping.toLowerCase().startsWith('yes');
                  const isNo = mapping.toLowerCase() === 'no';
                  return (
                    <td
                      key={ri}
                      className={isYes ? 'report-viewer__table-cell--yes' : isNo ? 'report-viewer__table-cell--no' : ''}
                    >
                      {mapping}
                    </td>
                  );
                })}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

function ClaimChartCard({
  claimChart,
  onExpand,
  columnsLocked,
  onToggleColumnsLocked,
}: {
  claimChart?: ClaimChartEntry[];
  onExpand: () => void;
  columnsLocked: boolean;
  onToggleColumnsLocked: () => void;
}) {
  return (
    <section className="report-viewer__claim-chart-card" aria-labelledby="claim-chart-title">
      <div className="report-viewer__claim-chart-header">
        <h3 id="claim-chart-title" className="report-section__title">Claim Chart</h3>
        <Button tone="default" size="small" onClick={onExpand}>
          <Maximize2 size={16} />
          Expand view
        </Button>
      </div>
      <ClaimChartTable
        claimChart={claimChart}
        columnsLocked={columnsLocked}
        onToggleColumnsLocked={onToggleColumnsLocked}
      />
    </section>
  );
}

export default function ReportViewer({ report, metadata, sessionId, loading }: ReportViewerProps) {
  const [claimChartExpanded, setClaimChartExpanded] = useState(false);
  const [claimChartColumnsLocked, setClaimChartColumnsLocked] = useState(false);
  const patentNum = metadata?.patent_number || 'patent';

  const downloadFile = async (format: 'csv' | 'md') => {
    const resp = await fetch(`${API_BASE}/api/download/${sessionId}/${format}`, {
      credentials: 'include',
    });
    const blob = await resp.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const base = patentNum.replace(/\s/g, '_');
    a.download = format === 'csv'
      ? `Invalidity_Claim_Chart_${base}.csv`
      : `Invalidity_Report_${base}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadReferencePdf = async (refId: string) => {
    const resp = await fetch(`${API_BASE}/api/reference-pdf/${sessionId}/${refId}`, {
      credentials: 'include',
    });
    if (!resp.ok) {
      console.error(`Failed to download PDF for ${refId}: ${resp.status}`);
      return;
    }
    const blob = await resp.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${refId}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="report-viewer">
        <SkeletonBlock />
        <SkeletonBlock />
        <SkeletonBlock />
        <SkeletonBlock />
        <SkeletonBlock />
      </div>
    );
  }

  if (!report) return null;

  const kf = report.key_findings || {};
  const sl = report.search_log || {};

  return (
    <div className="report-viewer">
      {/* Deliverables */}
      <Section title="Deliverables">
        <div className="report-viewer__deliverables">
          <FileCard
            name={`Invalidity_Report_${patentNum}.md`}
            icon={FileCode2}
            onClick={() => downloadFile('md')}
          />
          <FileCard
            name={`Invalidity_Claim_Chart_${patentNum}.csv`}
            icon={Table2}
            onClick={() => downloadFile('csv')}
          />
          {getRefColumns(report.claim_chart).map((refId) => (
            <FileCard
              key={refId}
              name={`${refId}.pdf`}
              icon={FileText}
              onClick={() => downloadReferencePdf(refId)}
            />
          ))}
        </div>
      </Section>

      <ClaimChartCard
        claimChart={report.claim_chart}
        onExpand={() => setClaimChartExpanded(true)}
        columnsLocked={claimChartColumnsLocked}
        onToggleColumnsLocked={() => setClaimChartColumnsLocked(prev => !prev)}
      />

      {claimChartExpanded && (
        <div className="report-viewer__chart-modal" role="dialog" aria-modal="true" aria-labelledby="claim-chart-modal-title">
          <div className="report-viewer__chart-modal-card">
            <div className="report-viewer__chart-modal-header">
              <h3 id="claim-chart-modal-title" className="report-section__title">Claim Chart</h3>
              <div className="report-viewer__chart-modal-actions">
                <Button tone="default" size="small" onClick={() => downloadFile('csv')}>
                  <Download size={16} />
                  Download
                </Button>
                <Button
                  tone="default"
                  variant="solid"
                  size="small"
                  iconOnly
                  aria-label="Close claim chart"
                  onClick={() => setClaimChartExpanded(false)}
                >
                  <X size={16} />
                </Button>
              </div>
            </div>
            <ClaimChartTable
              claimChart={report.claim_chart}
              className="report-viewer__claim-chart-scroll--fullscreen"
              columnsLocked={claimChartColumnsLocked}
              onToggleColumnsLocked={() => setClaimChartColumnsLocked(prev => !prev)}
            />
          </div>
        </div>
      )}

      {/* Key Findings */}
      <Section title="Key Findings">
        <div className="report-viewer__findings">
          {metadata?.patent_number && (
            <p><strong>Patent Number:</strong> {metadata.patent_number}</p>
          )}
          <p><strong>Priority Date:</strong> {kf.priority_date || 'N/A'}</p>
          <p><strong>Patent Summary:</strong> {kf.patent_summary || 'N/A'}</p>
          <p><strong>Claim Decomposition:</strong> {kf.claim_buckets_summary || 'N/A'}</p>
          <p><strong>Strongest Invalidity Paths:</strong> {kf.strongest_invalidity_paths || 'N/A'}</p>
        </div>
      </Section>

      {/* Claim Buckets */}
      <Section title="Claim Buckets">
        <div className="report-viewer__buckets">
          {(report.claim_buckets || []).map((b, i) => (
            <div key={i} className="report-viewer__bucket-item">
              <strong>{b.name}</strong>: {b.description}
              <span className="report-viewer__bucket-claims">(Claims {(b.related_claims || []).join(', ')})</span>
            </div>
          ))}
        </div>
      </Section>

      {/* Search Log */}
      <Section title="Search Log">
        <div className="report-viewer__search-log">
          {sl.keywords_synonyms && sl.keywords_synonyms.length > 0 && (
            <div>
              <strong>Keywords & Synonyms:</strong>
              <p className="report-viewer__search-detail">{sl.keywords_synonyms.join(', ')}</p>
            </div>
          )}
          {sl.cpc_ipc_classes && sl.cpc_ipc_classes.length > 0 && (
            <div>
              <strong>CPC/IPC Classes:</strong>
              <p className="report-viewer__search-detail">{sl.cpc_ipc_classes.join(', ')}</p>
            </div>
          )}
          {sl.assignee_inventor_searches && sl.assignee_inventor_searches.length > 0 && (
            <div>
              <strong>Assignee/Inventor Searches:</strong>
              <p className="report-viewer__search-detail">{sl.assignee_inventor_searches.join(', ')}</p>
            </div>
          )}
          {sl.citation_chaining && (
            <div>
              <strong>Citation Chaining:</strong>
              <p className="report-viewer__search-detail">{sl.citation_chaining}</p>
            </div>
          )}
          {sl.best_hit_queries && sl.best_hit_queries.length > 0 && (
            <div>
              <strong>Best-Hit Queries:</strong>
              {sl.best_hit_queries.map((q, i) => (
                <p key={i} className="report-viewer__search-detail">
                  [{q.target}] {q.query} ({q.result_count} results)
                </p>
              ))}
            </div>
          )}
        </div>
      </Section>

      {/* Section 102 */}
      <Section title="Strong §102 Candidates">
        {(report.section_102_candidates || []).length === 0 ? (
          <p className="report-viewer__empty">No strong §102 candidates identified.</p>
        ) : (
          <div className="report-viewer__candidates">
            {report.section_102_candidates!.map((c, i) => (
              <div key={i} className="report-viewer__candidate">
                <div className="report-viewer__candidate-header">
                  <strong>{c.reference_number}</strong>
                  <span className="report-viewer__candidate-title">{c.title}</span>
                </div>
                {c.priority_date && (
                  <p className="report-viewer__candidate-detail"><strong>Priority Date:</strong> {c.priority_date}</p>
                )}
                <p className="report-viewer__candidate-detail"><strong>Applicable Claims:</strong> {(c.applicable_claims || []).join(', ')}</p>
                <p className="report-viewer__candidate-detail"><strong>Key Mapping:</strong> {c.key_mapping}</p>
                {c.publication_date && <p className="report-viewer__candidate-detail report-viewer__candidate-title">Published: {c.publication_date}</p>}
                {c.relevant_excerpt && (
                  <p className="report-viewer__candidate-detail report-viewer__candidate-title"><em>"{c.relevant_excerpt}"</em></p>
                )}
                {c.url && (
                  <a href={c.url} target="_blank" rel="noopener noreferrer" className="report-viewer__candidate-link">
                    {c.url}
                  </a>
                )}
              </div>
            ))}
          </div>
        )}
      </Section>

      {/* Section 103 */}
      <Section title="Strong §103 Candidates">
        {(report.section_103_candidates || []).length === 0 ? (
          <p className="report-viewer__empty">No strong §103 candidates identified.</p>
        ) : (
          <div className="report-viewer__candidates">
            {report.section_103_candidates!.map((c, i) => {
              const refs = c.references || [];
              const priorityDates = c.reference_priority_dates || {};
              return (
                <div key={i} className="report-viewer__candidate">
                  <div className="report-viewer__candidate-header">
                    <strong>Combination:</strong>
                    <span>{refs.join(' + ')}</span>
                  </div>
                  {refs.length > 0 && (
                    <ul className="report-viewer__candidate-refs">
                      {refs.map((ref, ri) => (
                        <li key={ri} className="report-viewer__candidate-ref">
                          <strong>{ref}</strong>
                          <span className="report-viewer__candidate-ref-date">
                            Priority Date: {priorityDates[ref] || '—'}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                  <p className="report-viewer__candidate-detail"><strong>Rationale:</strong> {c.combination_rationale}</p>
                  <p className="report-viewer__candidate-detail"><strong>Applicable Claims:</strong> {(c.applicable_claims || []).join(', ')}</p>
                  {c.key_mapping && <p className="report-viewer__candidate-detail"><strong>Key Mapping:</strong> {c.key_mapping}</p>}
                </div>
              );
            })}
          </div>
        )}
      </Section>
    </div>
  );
}

function getRefColumns(claimChart?: ClaimChartEntry[]) {
  const refs = new Set<string>();
  for (const claim of claimChart || []) {
    for (const lim of claim.limitations || []) {
      for (const ref of lim.references || []) {
        refs.add(ref.ref_id);
      }
    }
  }
  return [...refs];
}

function getRefPriorityDates(claimChart?: ClaimChartEntry[]): Record<string, string> {
  const dates: Record<string, string> = {};
  for (const claim of claimChart || []) {
    for (const lim of claim.limitations || []) {
      for (const ref of lim.references || []) {
        if (dates[ref.ref_id]) continue;
        const date = ref.priority_date || ref.publication_date;
        if (date) dates[ref.ref_id] = date;
      }
    }
  }
  return dates;
}
