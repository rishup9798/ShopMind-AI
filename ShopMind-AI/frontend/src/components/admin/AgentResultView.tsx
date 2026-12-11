import React from 'react';
import { label, money } from '../../lib/format';
import Badge from '../ui/Badge';

type Data = Record<string, any>;

const Text: React.FC<{ title: string; children?: React.ReactNode }> = ({ title, children }) =>
  children ? (
    <div>
      <span className="block text-[10px] font-semibold uppercase tracking-wider text-text-secondary">{title}</span>
      <p className="whitespace-pre-line break-words">{children}</p>
    </div>
  ) : null;

const List: React.FC<{ title: string; items?: string[] }> = ({ title, items }) =>
  items?.length ? (
    <div>
      <span className="block text-[10px] font-semibold uppercase tracking-wider text-text-secondary">{title}</span>
      <ul className="list-disc pl-4">{items.map((i, n) => <li key={n}>{i}</li>)}</ul>
    </div>
  ) : null;

const content = (d: Data) => (
  <>
    <Text title="Suggested title">{d.optimized_title}</Text>
    <Text title="Short description">{d.short_description}</Text>
    <Text title="Full description">{d.full_description}</Text>
    <List title="Key features" items={d.key_features} />
    <Text title="SEO keywords">{d.seo_keywords?.join(', ')}</Text>
    <Text title="Meta title">{d.meta_title}</Text>
    <Text title="Meta description">{d.meta_description}</Text>
  </>
);

const pricing = (d: Data) => (
  <>
    <p className="text-sm">
      <span className="text-text-secondary">Current {money(d.current_price)} → recommended </span>
      <strong className="text-navy">{money(d.recommended_price)}</strong>
    </p>
    <Text title="Reasoning">{d.reasoning}</Text>
    <Text title="Based on">
      {`Cost ${money(d.cost_price)} · floor ${money(d.minimum_safe_price)} · estimated margin ${d.estimated_margin ?? '—'}% · ${d.units_sold_30d ?? 0} sold in 30 days`}
    </Text>
    <List
      title="Competitor prices used"
      items={d.competitor_sources?.map((s: Data) => `${s.competitor}: ${money(s.price)} (source: ${s.source}, observed ${s.observed_on ?? 'unknown'})`)}
    />
  </>
);

const sentiment = (d: Data) => (
  <>
    <p>
      <strong className="capitalize">{d.overall_sentiment}</strong> · {d.review_count} reviews · average {d.average_rating} / 5
    </p>
    {d.sentiment_distribution && (
      <p className="text-text-secondary">
        {d.sentiment_distribution.positive} positive · {d.sentiment_distribution.neutral} neutral · {d.sentiment_distribution.negative} negative
      </p>
    )}
    <Text title="Summary">{d.summary}</Text>
    <List title="Positive themes" items={d.positive_themes} />
    <List title="Negative themes" items={d.negative_themes} />
    <List title="Common complaints" items={d.common_complaints} />
    <List title="Customer suggestions" items={d.customer_suggestions} />
    <List title="Recommended improvements" items={d.improvement_recommendations} />
  </>
);

const marketing = (d: Data) => (
  <>
    <Text title="Campaign">{d.campaign_name}</Text>
    <Text title="Copy">{d.campaign_copy}</Text>
    <Text title="Social caption">{d.social_caption}</Text>
    <Text title="Email subject">{d.email_subject}</Text>
    <Text title="Channels">{d.suggested_channels?.join(', ')}</Text>
  </>
);

const competitors = (d: Data) => (
  <>
    <p>
      <strong>{d.product_analyzed}</strong> · our price {money(d.our_price)} · <Badge variant="info">{d.market_position}</Badge>
    </p>
    <Text title="Summary">{d.summary}</Text>
    <Text title="Recommended action">{d.recommended_action}</Text>
    {d.competitors?.length > 0 && (
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead className="text-text-secondary">
            <tr><th className="py-1 pr-3">Competitor</th><th className="pr-3">Price</th><th className="pr-3">Difference</th><th>Source</th></tr>
          </thead>
          <tbody className="divide-y divide-border">
            {d.competitors.map((c: Data, i: number) => (
              <tr key={i}>
                <td className="py-1 pr-3">{c.competitor_name}</td>
                <td className="pr-3">{money(c.competitor_price)}</td>
                <td className="pr-3">{c.difference_percent != null ? `${c.difference_percent}%` : '—'}</td>
                <td>{c.data_source}{c.observed_on ? ` (${c.observed_on})` : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
  </>
);

const operations = (d: Data) => (
  <>
    <p>{d.skus_requiring_action} of {d.total_sku_evaluated} products need attention.</p>
    <Text title="Summary">{d.summary}</Text>
    <List title="Priorities" items={d.priorities} />
    {d.recommendations?.length > 0 && (
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead className="text-text-secondary">
            <tr><th className="py-1 pr-3">Product</th><th className="pr-3">Available</th><th className="pr-3">Reorder at</th><th className="pr-3">Status</th><th>Suggested order</th></tr>
          </thead>
          <tbody className="divide-y divide-border">
            {d.recommendations.map((r: Data) => (
              <tr key={r.product_id}>
                <td className="py-1 pr-3">{r.product_name}</td>
                <td className="pr-3">{r.available_quantity}</td>
                <td className="pr-3">{r.reorder_point}</td>
                <td className="pr-3">{label(String(r.inventory_status))}</td>
                <td>{r.recommended_reorder_quantity}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
  </>
);

const VIEWS: Record<string, (d: Data) => React.ReactNode> = {
  product_content: content,
  pricing_recommendation: pricing,
  customer_sentiment: sentiment,
  marketing_campaign: marketing,
  competitor_analysis: competitors,
  operations_optimization: operations,
};

const AgentResultView: React.FC<{ type: string; data: Data }> = ({ type, data }) => (
  <div className="space-y-2 text-xs text-text-primary">
    {VIEWS[type]?.(data) ?? <pre className="overflow-x-auto">{JSON.stringify(data, null, 2)}</pre>}
  </div>
);

export default AgentResultView;
