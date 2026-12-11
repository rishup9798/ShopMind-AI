from typing import List

from pydantic import BaseModel, Field

from app.agents.runtime import AgentSpec


class ProductContent(BaseModel):
    optimized_title: str = Field(max_length=255)
    short_description: str = Field(max_length=500)
    full_description: str = Field(max_length=10000)
    key_features: List[str] = Field(max_length=12)
    seo_keywords: List[str] = Field(max_length=15)
    meta_title: str = Field(max_length=255)
    meta_description: str = Field(max_length=500)
    suggested_tags: List[str] = Field(max_length=12)


SPEC_HEADING = "Specifications:"


def facts(p: dict) -> dict:
    return {"product_analyzed": p["name"]}


def demo(p: dict, _: dict) -> dict:
    name, brand, category = p["name"], p.get("brand"), p.get("category")
    specs = p.get("specifications") or {}
    base = (p.get("description") or "").split(SPEC_HEADING)[0].strip()
    if not base:
        base = f"{name}{f' by {brand}' if brand else ''}{f', in our {category} range' if category else ''}."
    spec_lines = [f"{k}: {v}" for k, v in specs.items()]
    full = base + (f"\n\n{SPEC_HEADING}\n" + "\n".join(f"- {s}" for s in spec_lines) if spec_lines else "")
    short = base if len(base) <= 160 else base[:157].rsplit(" ", 1)[0] + "..."
    keywords = [k for k in [name.lower(), (brand or "").lower(), (category or "").lower()] if k]
    keywords += [str(t).lower() for t in (p.get("tags") or [])]
    title = name if not brand or brand.lower() in name.lower() else f"{brand} {name}"
    return {
        "optimized_title": title[:255],
        "short_description": short[:500],
        "full_description": full[:10000],
        "key_features": spec_lines[:12],
        "seo_keywords": list(dict.fromkeys(keywords))[:15],
        "meta_title": f"{title}{f' | {category}' if category else ''}"[:255],
        "meta_description": short[:500],
        "suggested_tags": list(dict.fromkeys([str(t).lower() for t in (p.get("tags") or [])]
                                             + ([category.lower()] if category else [])))[:12],
    }


SPEC = AgentSpec(
    key="product", name="Product Content Specialist", task_type="content_optimization",
    result_type="product_content",
    role="Product Content Specialist",
    goal="Write accurate, readable product copy and search metadata.",
    backstory="You are an e-commerce copywriter who never states anything the product record does not support.",
    task="Write an improved title, short and full descriptions, key features, SEO metadata and tags.",
    tool_name="product_record", tool_description="Returns the catalogue record for the product.",
    output_model=ProductContent, facts=facts, demo=demo,
)
