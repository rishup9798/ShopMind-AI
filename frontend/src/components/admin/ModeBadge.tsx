import React from 'react';
import Badge from '../ui/Badge';
import type { AgentMode } from '../../types';

/** Every piece of agent output says how it was produced. */
const ModeBadge: React.FC<{ mode?: string | null; model?: string | null }> = ({ mode, model }) => {
  if (!mode) return null;
  if (mode === ('llm' satisfies AgentMode)) return <Badge variant="success">AI model{model ? `: ${model}` : ''}</Badge>;
  if (mode === ('rules' satisfies AgentMode)) return <Badge variant="neutral">Rule-based, no model call</Badge>;
  return <Badge variant="warning">Demo output, not AI</Badge>;
};

export default ModeBadge;
