import React from 'react';
import { FileText, Table2, Download } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

interface ClaimChartLimitation {
  limitation: string;
  references?: { ref_id: string; mapping: string }[];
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
  publication_date?: string;
  relevant_excerpt?: string;
  url?: string;
}

interface Section103Candidate {
  references?: string[];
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
    <div className="bg-bg-1 border border-border-2 rounded-2xl p-5 flex flex-col gap-3">
      <div className="skeleton h-5 w-full" />
      <div className="skeleton h-5 w-full" />
      <div className="skeleton h-5 w-[75%]" />
    </div>
  );
}

function Section({ title, children, loading }: { title: string; children: React.ReactNode; loading?: boolean }) {
  if (loading) return <SkeletonBlock />;
  return (
    <div className="bg-bg-1 border border-border-2 rounded-2xl p-5 flex flex-col gap-3">
      <h3 className="text-lg font-semibold text-fg-1">{title}</h3>
      {children}
    </div>
  );
}

function FileCard({ name, icon: Icon, onClick }: { name: string; icon: LucideIcon; onClick: () => void }) {
  const isSpreadsheet = name.endsWith('.xlsx');
  return (
    <button onClick={onClick} className="flex gap-3 items-center p-2 rounded-xl border border-border-3 hover:bg-brand-100 transition-colors">
      <div className={`rounded-md p-1.5 ${isSpreadsheet ? 'bg-success' : 'bg-error'}`}>
        <Icon size={16} className="text-white" />
      </div>
      <span className="text-sm font-medium text-fg-1 truncate">{name}</span>
      <Download size={14} className="text-fg-2 ml-auto" />
    </button>
  );
}

export default function ReportViewer({ report, metadata, sessionId, loading }: ReportViewerProps) {
  const patentNum = metadata?.patent_number || 'patent';

  const downloadFile = async (format: string) => {
    const resp = await fetch(`/api/download/${sessionId}/${format}`);
    const blob = await resp.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Invalidity_Report_${patentNum.replace(/\s/g, '_')}.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="w-full max-w-[790px] flex flex-col gap-5">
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
    <div className="w-full max-w-[790px] flex flex-col gap-5">
      {/* Deliverables */}
      <Section title="Deliverables">
        <div className="flex gap-4 flex-wrap">
          <FileCard
            name={`Invalidity_Report_${patentNum}.xlsx`}
            icon={Table2}
            onClick={() => downloadFile('xlsx')}
          />
          <FileCard
            name={`Invalidity_Report_${patentNum}.csv`}
            icon={FileText}
            onClick={() => downloadFile('csv')}
          />
        </div>
      </Section>

      {/* Key Findings */}
      <Section title="Key Findings">
        <div className="flex flex-col gap-2 text-sm text-fg-1">
          <p><strong>Priority Date:</strong> {kf.priority_date || 'N/A'}</p>
          <p><strong>Patent Summary:</strong> {kf.patent_summary || 'N/A'}</p>
          <p><strong>Claim Decomposition:</strong> {kf.claim_buckets_summary || 'N/A'}</p>
          <p><strong>Strongest Invalidity Paths:</strong> {kf.strongest_invalidity_paths || 'N/A'}</p>
        </div>
      </Section>

      {/* Claim Buckets */}
      <Section title="Claim Buckets">
        <div className="flex flex-col gap-2">
          {(report.claim_buckets || []).map((b, i) => (
            <div key={i} className="text-sm text-fg-1">
              <strong>{b.name}</strong>: {b.description}
              <span className="text-fg-2 ml-2">(Claims {(b.related_claims || []).join(', ')})</span>
            </div>
          ))}
        </div>
      </Section>

      {/* Search Log */}
      <Section title="Search Log">
        <div className="flex flex-col gap-3 text-sm text-fg-1">
          {sl.keywords_synonyms && sl.keywords_synonyms.length > 0 && (
            <div>
              <strong>Keywords & Synonyms:</strong>
              <p className="text-fg-2 mt-1">{sl.keywords_synonyms.join(', ')}</p>
            </div>
          )}
          {sl.cpc_ipc_classes && sl.cpc_ipc_classes.length > 0 && (
            <div>
              <strong>CPC/IPC Classes:</strong>
              <p className="text-fg-2 mt-1">{sl.cpc_ipc_classes.join(', ')}</p>
            </div>
          )}
          {sl.assignee_inventor_searches && sl.assignee_inventor_searches.length > 0 && (
            <div>
              <strong>Assignee/Inventor Searches:</strong>
              <p className="text-fg-2 mt-1">{sl.assignee_inventor_searches.join(', ')}</p>
            </div>
          )}
          {sl.citation_chaining && (
            <div>
              <strong>Citation Chaining:</strong>
              <p className="text-fg-2 mt-1">{sl.citation_chaining}</p>
            </div>
          )}
          {sl.best_hit_queries && sl.best_hit_queries.length > 0 && (
            <div>
              <strong>Best-Hit Queries:</strong>
              {sl.best_hit_queries.map((q, i) => (
                <p key={i} className="text-fg-2 mt-1">
                  [{q.target}] {q.query} ({q.result_count} results)
                </p>
              ))}
            </div>
          )}
        </div>
      </Section>

      {/* Claim Chart */}
      <Section title="Claim Chart">
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-fg-1 text-white">
                <th className="border border-border-3 p-2 text-left font-semibold min-w-[80px]">Claim</th>
                <th className="border border-border-3 p-2 text-left font-semibold min-w-[200px]">Limitation</th>
                {getRefColumns(report.claim_chart).map((ref, i) => (
                  <th key={i} className="border border-border-3 p-2 text-left font-semibold min-w-[200px]">
                    Ref {i + 1}: {ref}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(report.claim_chart || []).map((claim) =>
                (claim.limitations || []).map((lim, j) => {
                  const refs = getRefColumns(report.claim_chart);
                  return (
                    <tr key={`${claim.claim_number}-${j}`} className="hover:bg-brand-100">
                      <td className="border border-border-3 p-2 align-top font-semibold">
                        {j === 0 ? claim.claim_number : ''}
                      </td>
                      <td className="border border-border-3 p-2 align-top">{lim.limitation}</td>
                      {refs.map((refId, ri) => {
                        const match = (lim.references || []).find(r => r.ref_id === refId);
                        const mapping = match?.mapping || 'No';
                        const isYes = mapping.toLowerCase().startsWith('yes');
                        return (
                          <td
                            key={ri}
                            className={`border border-border-3 p-2 align-top ${
                              isYes ? 'bg-green-50' : mapping.toLowerCase() === 'no' ? 'bg-red-50' : ''
                            }`}
                          >
                            {mapping}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Section>

      {/* Section 102 */}
      <Section title="Strong §102 Candidates">
        {(report.section_102_candidates || []).length === 0 ? (
          <p className="text-sm text-fg-2">No strong §102 candidates identified.</p>
        ) : (
          <div className="flex flex-col gap-4">
            {report.section_102_candidates!.map((c, i) => (
              <div key={i} className="text-sm text-fg-1 border-b border-border-2 pb-3 last:border-0">
                <div className="flex gap-2 items-baseline">
                  <strong>{c.reference_number}</strong>
                  <span className="text-fg-2">{c.title}</span>
                </div>
                <p className="mt-1"><strong>Applicable Claims:</strong> {(c.applicable_claims || []).join(', ')}</p>
                <p className="mt-1"><strong>Key Mapping:</strong> {c.key_mapping}</p>
                {c.publication_date && <p className="mt-1 text-fg-2">Published: {c.publication_date}</p>}
                {c.relevant_excerpt && (
                  <p className="mt-1 text-fg-2 italic">"{c.relevant_excerpt}"</p>
                )}
                {c.url && (
                  <a href={c.url} target="_blank" rel="noopener noreferrer" className="text-bg-brand underline mt-1 block">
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
          <p className="text-sm text-fg-2">No strong §103 candidates identified.</p>
        ) : (
          <div className="flex flex-col gap-4">
            {report.section_103_candidates!.map((c, i) => (
              <div key={i} className="text-sm text-fg-1 border-b border-border-2 pb-3 last:border-0">
                <div className="flex gap-2 items-baseline">
                  <strong>Combination:</strong>
                  <span>{(c.references || []).join(' + ')}</span>
                </div>
                <p className="mt-1"><strong>Rationale:</strong> {c.combination_rationale}</p>
                <p className="mt-1"><strong>Applicable Claims:</strong> {(c.applicable_claims || []).join(', ')}</p>
                {c.key_mapping && <p className="mt-1"><strong>Key Mapping:</strong> {c.key_mapping}</p>}
              </div>
            ))}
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
