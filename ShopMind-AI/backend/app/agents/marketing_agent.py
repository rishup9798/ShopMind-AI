from typing import List

from pydantic import BaseModel, Field

from app.agents.runtime import AgentSpec


class CampaignDraft(BaseModel):
    campaign_name: str = Field(max_length=255)
    campaign_copy: str = Field(max_length=5000)
    social_caption: str = Field(max_length=2000)
    email_subject: str = Field(max_length=255)
    email_body: str = Field(max_length=10000)
    suggested_channels: List[str] = Field(max_length=6)


def facts(p: dict) -> dict:
    return {
        "campaign_objective": p["objective"],
        "target_audience": p["target_audience"],
        # What to measure. No targets: there is no historical campaign data to base them on.
        "success_metrics": {"to_track": "Click-through rate, conversion rate, revenue attributed"},
    }


def demo(p: dict, _: dict) -> dict:
    name = p.get("product_name") or "our catalogue"
    about = (p.get("description") or "").split("Specifications:")[0].strip()
    price = f" Now ${p['price']:.2f}." if p.get("price") else ""
    tag = "".join(ch for ch in name.title() if ch.isalnum())
    return {
        "campaign_name": f"{p['objective']}: {name}"[:255],
        "campaign_copy": f"Meet {name}. {about}{price}".strip()[:5000],
        "social_caption": f"{name}.{price} #ShopMind #{tag}"[:2000],
        "email_subject": f"Take a look at {name}"[:255],
        "email_body": f"Hello,\n\nWe would like to introduce {name}. {about}{price}\n\nThe ShopMind team"[:10000],
        "suggested_channels": ["Email", "Social media"],
    }


SPEC = AgentSpec(
    key="marketing", name="Marketing Strategist", task_type="campaign_generation",
    result_type="marketing_campaign",
    role="Marketing Strategist",
    goal="Draft campaign copy that fits the objective and audience.",
    backstory="You write honest marketing. A person edits and approves every draft before use.",
    task="Draft a campaign name, copy, social caption, email subject and body, and channels.",
    tool_name="campaign_brief", tool_description="Returns the product record, objective and audience.",
    output_model=CampaignDraft, facts=facts, demo=demo,
)
