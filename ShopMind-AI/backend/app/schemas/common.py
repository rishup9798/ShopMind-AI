from decimal import Decimal
from typing import Annotated

from pydantic import Field, PlainSerializer, StringConstraints

# Stored as Decimal, sent to clients as a JSON number
_as_number = PlainSerializer(float, return_type=float, when_used="json")
Money = Annotated[Decimal, _as_number]
PositiveMoney = Annotated[Decimal, Field(gt=0, max_digits=10, decimal_places=2), _as_number]

HttpUrlStr = Annotated[str, StringConstraints(strip_whitespace=True, max_length=500, pattern=r"^https?://\S+$")]
Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=255)]
