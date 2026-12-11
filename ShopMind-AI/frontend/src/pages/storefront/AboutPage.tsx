import React from 'react';
import { Bot, ShieldCheck, Zap, Database, Cpu, RefreshCw } from 'lucide-react';

const AboutPage: React.FC = () => {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-16">
      <div className="text-center space-y-4">
        <span className="px-3 py-1 rounded-full bg-navy/5 text-navy text-xs font-semibold uppercase tracking-wider border border-navy/10">
          About the Platform
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-navy tracking-tight">
          Smarter Retail. Better Decisions. Stronger Business.
        </h1>
        <p className="text-sm sm:text-base text-text-secondary max-w-2xl mx-auto leading-relaxed">
          ShopMind AI is a demonstration storefront with an operations console, built with FastAPI, React and CrewAI. It runs on SQLite or PostgreSQL.
        </p>
      </div>

      {/* 6 Agents Breakdown */}
      <div className="space-y-6">
        <h2 className="text-xl font-bold text-text-primary text-center">
          Six AI Agents, With Human Approval
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="bg-white p-5 rounded-xl border border-border shadow-xs space-y-2">
            <div className="flex items-center gap-2 text-navy font-semibold text-sm">
              <Cpu className="w-4 h-4 text-green" />
              Product Content Specialist
            </div>
            <p className="text-xs text-text-secondary leading-relaxed">
              Drafts descriptions and SEO fields from the product record. Staff review and approve before anything is saved.
            </p>
          </div>

          <div className="bg-white p-5 rounded-xl border border-border shadow-xs space-y-2">
            <div className="flex items-center gap-2 text-navy font-semibold text-sm">
              <Zap className="w-4 h-4 text-green" />
              Pricing Intelligence Agent
            </div>
            <p className="text-xs text-text-secondary leading-relaxed">
              Recommends a price from the recorded cost, recent sales and competitor observations. Applied only after approval.
            </p>
          </div>

          <div className="bg-white p-5 rounded-xl border border-border shadow-xs space-y-2">
            <div className="flex items-center gap-2 text-navy font-semibold text-sm">
              <Bot className="w-4 h-4 text-green" />
              Customer Sentiment Analyst
            </div>
            <p className="text-xs text-text-secondary leading-relaxed">
              Summarises the reviews of a product: themes, complaints, suggestions and the rating distribution.
            </p>
          </div>

          <div className="bg-white p-5 rounded-xl border border-border shadow-xs space-y-2">
            <div className="flex items-center gap-2 text-navy font-semibold text-sm">
              <Database className="w-4 h-4 text-green" />
              Competitor Research Agent
            </div>
            <p className="text-xs text-text-secondary leading-relaxed">
              Compares our price with competitor prices that staff have recorded, citing each source. It does not browse the web.
            </p>
          </div>

          <div className="bg-white p-5 rounded-xl border border-border shadow-xs space-y-2">
            <div className="flex items-center gap-2 text-navy font-semibold text-sm">
              <RefreshCw className="w-4 h-4 text-green" />
              Marketing Strategy Specialist
            </div>
            <p className="text-xs text-text-secondary leading-relaxed">
              Drafts campaign copy, captions and email text for review. Nothing is sent or published.
            </p>
          </div>

          <div className="bg-white p-5 rounded-xl border border-border shadow-xs space-y-2">
            <div className="flex items-center gap-2 text-navy font-semibold text-sm">
              <ShieldCheck className="w-4 h-4 text-green" />
              Retail Operations Coordinator
            </div>
            <p className="text-xs text-text-secondary leading-relaxed">
              Finds low stock and suggests reorder quantities from recent sales, for an administrator to approve.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AboutPage;
