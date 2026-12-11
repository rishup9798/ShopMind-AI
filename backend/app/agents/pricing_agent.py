from pydantic import BaseModel, Field

from app.agents.runtime import AgentSpec

MIN_MARKUP = 1.25  # price floor: cost + 25%
MAX_STEP = 0.20  # a model may not move a price more than this in one recommendation
DEMO_STEP = 0.10


class PricingAdvice(BaseModel):
    recommended_price: float = Field(gt=0)
    reasoning: str = Field(max_length=2000)


def facts(p: dict) -> dict:
    prices = [o["price"] for o in p.get("competitor_offers", [])]
    return {
        "current_price": p["current_price"],
        "cost_price": p["cost_price"],
        "minimum_safe_price": round(p["cost_price"] * MIN_MARKUP, 2),
        "competitor_price_min": min(prices) if prices else None,
        "competitor_price_max": max(prices) if prices else None,
        "competitor_price_avg": round(sum(prices) / len(prices), 2) if prices else None,
        "competitor_sources": p.get("competitor_offers", []),
        "units_sold_30d": p.get("units_sold_30d", 0),
        "basis": "competitor_records" if prices else "cost_only",
    }


def demo(p: dict, f: dict) -> dict:
    current, floor = f["current_price"], f["minimum_safe_price"]
    average = f["competitor_price_avg"]
    if average is None:
        target = max(current, floor)
        why = ("No competitor prices are recorded for this product, so there is no market basis for a change. "
               + ("The current price is below the margin floor and is raised to it." if current < floor
                  else "Hold the current price."))
    else:
        target = min(max(average * 0.98, current * (1 - DEMO_STEP)), current * (1 + DEMO_STEP))
        target = max(target, floor)
        why = (f"Rule: aim 2% under the average of {len(p['competitor_offers'])} recorded competitor price(s) "
               f"(${average:.2f}), move at most 10% per step, never below cost + 25% (${floor:.2f}).")
    return {"recommended_price": round(target, 2), "reasoning": why}


def guard(p: dict, f: dict, out: dict) -> dict:
    current, floor = f["current_price"], f["minimum_safe_price"]
    proposed = round(out["recommended_price"], 2)
    if f["competitor_price_avg"] is None:
        allowed = max(current, floor)
    else:
        allowed = max(min(max(proposed, current * (1 - MAX_STEP)), current * (1 + MAX_STEP)), floor)
    allowed = round(allowed, 2)
    if allowed != proposed:
        out["reasoning"] += f" [Adjusted by business rules from ${proposed:.2f} to ${allowed:.2f}.]"
    out["recommended_price"] = allowed
    out["estimated_margin"] = round((allowed - f["cost_price"]) / allowed * 100, 1)
    return out


SPEC = AgentSpec(
    key="pricing", name="Pricing Intelligence Specialist", task_type="pricing_optimization",
    result_type="pricing_recommendation",
    role="Pricing Intelligence Specialist",
    goal="Recommend a defensible retail price that protects margin.",
    backstory="You are a careful pricing analyst. A person approves every change you suggest.",
    task=("Recommend one price using the cost, margin floor, recorded competitor prices and recent unit sales. "
          "Explain the reasoning in plain language."),
    tool_name="pricing_records", tool_description="Returns cost, current price, competitor offers and sales.",
    output_model=PricingAdvice, facts=facts, demo=demo, guard=guard,
)
