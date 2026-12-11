import React, { useState } from 'react';
import { DollarSign, Globe, Megaphone, MessageSquare, ShieldCheck, Sparkles } from 'lucide-react';
import * as intelligenceApi from '../../api/intelligence';
import AgentRunner from '../../components/admin/AgentRunner';
import ProductSelect, { useProductOptions } from '../../components/admin/ProductSelect';
import Card from '../../components/ui/Card';
import Notice from '../../components/ui/Notice';
import PageHeader from '../../components/ui/PageHeader';
import { useMeta } from '../../hooks/useMeta';

const IntelligencePage: React.FC = () => {
  const [selected, setSelected] = useState('');
  const products = useProductOptions();
  const productId = selected || products[0]?.id || '';
  const meta = useMeta();

  const agents = [
    { name: 'Product Content Specialist', icon: Sparkles, type: 'product_content', button: 'Draft product content', perProduct: true,
      text: 'Drafts descriptions and SEO fields from the product record.', run: () => intelligenceApi.analyzeProductContent(productId) },
    { name: 'Pricing Intelligence Agent', icon: DollarSign, type: 'pricing_recommendation', button: 'Run pricing analysis', perProduct: true,
      text: 'Uses cost price, recent sales and recorded competitor prices.', run: () => intelligenceApi.analyzePricing(productId) },
    { name: 'Customer Sentiment Analyst', icon: MessageSquare, type: 'customer_sentiment', button: 'Analyze reviews', perProduct: true,
      text: 'Summarises the reviews stored for this product.', run: () => intelligenceApi.analyzeReviews(productId) },
    { name: 'Competitor Research Agent', icon: Globe, type: 'competitor_analysis', button: 'Compare competitors', perProduct: true,
      text: 'Compares recorded competitor prices. It does not browse the web.', run: () => intelligenceApi.analyzeCompetitors(productId) },
    { name: 'Marketing Strategy Specialist', icon: Megaphone, type: 'marketing_campaign', button: 'Generate campaign draft', perProduct: true,
      text: 'Creates a draft campaign for review. Nothing is sent.', run: () => intelligenceApi.generateMarketing({ product_id: productId }) },
    { name: 'Retail Operations Coordinator', icon: ShieldCheck, type: 'operations_optimization', button: 'Review inventory', perProduct: false,
      text: 'Checks stock levels across the store and suggests reorders.', run: () => intelligenceApi.analyzeOperations() },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Intelligence Studio"
        icon={<Sparkles className="w-6 h-6 text-green" />}
        subtitle="Run any of the six agents. Results are saved and can be reviewed later."
        actions={<div className="w-64 max-w-full"><ProductSelect label="Target product" value={productId} onChange={setSelected} /></div>}
      />
      {meta?.ai_mode === 'demo' && (
        <Notice>
          Demo mode is on. Figures are calculated from your records; the wording is a fixed template, not output from an AI model.
        </Notice>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {agents.map((agent) => (
          <Card key={agent.type} className="space-y-3" role="region" aria-label={agent.name}>
            <div>
              <h2 className="flex items-center gap-2 text-navy font-bold text-sm">
                <agent.icon className="w-4 h-4 text-green" />
                {agent.name}
              </h2>
              <p className="text-xs text-text-secondary mt-1">{agent.text}</p>
            </div>
            <AgentRunner
              resultType={agent.type}
              buttonLabel={agent.button}
              run={agent.run}
              productId={agent.perProduct && productId ? productId : undefined}
              disabled={agent.perProduct && !productId}
            />
          </Card>
        ))}
      </div>
    </div>
  );
};

export default IntelligencePage;
