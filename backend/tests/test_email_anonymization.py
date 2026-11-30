"""Tests for Email anonymization validation.

Ensures that anonymized email values remain valid email addresses.
"""

import re

import pytest

from app.agents.anonymization import (
    AnonymizationAgent,
    AnonymizationContext,
    _validate_email_format,
)
from app.agents.masking import (
    MaskingContext,
    generate_salt,
    generate_token_key,
    mask_value,
)
from app.classification.llm_client import MockLLMClient


# Simple email validation regex
EMAIL_RE = re.compile(r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$')


def test_fake_email_strategy_generates_valid_emails():
    """Fake Email strategy must generate valid email addresses."""
    ctx = MaskingContext("job1", generate_salt(), generate_token_key())
    
    for _ in range(10):
        email = mask_value("original@example.com", "Fake Email", "Email", ctx)
        assert isinstance(email, str)
        assert "@" in email
        assert EMAIL_RE.match(email), f"Generated email '{email}' is not valid"


def test_validate_email_format_accepts_valid_emails():
    """Valid emails should pass through unchanged."""
    valid_emails = [
        "john.doe@example.com",
        "jane_smith@company.org",
        "user123@test-domain.co.uk",
        "test+tag@example.com",
    ]
    
    result = _validate_email_format(valid_emails, "Email")
    
    assert len(result) == len(valid_emails)
    for original, validated in zip(valid_emails, result):
        assert validated == original


def test_validate_email_format_fixes_invalid_emails():
    """Invalid emails should be replaced with valid ones."""
    invalid_values = [
        "John Smith",  # Name, not email
        "not-an-email",  # Missing @ and domain
        "123456",  # Just numbers
        "",  # Empty string (should stay empty)
    ]
    
    result = _validate_email_format(invalid_values, "Email")
    
    assert len(result) == len(invalid_values)
    
    # First three should be replaced with valid emails
    for i in range(3):
        assert EMAIL_RE.match(result[i]), f"Fixed email '{result[i]}' is not valid"
        assert result[i] != invalid_values[i]
    
    # Empty string should stay empty
    assert result[3] == ""


def test_llm_anonymization_with_email_validation():
    """LLM anonymization for Email columns must produce valid emails."""
    llm = MockLLMClient()
    
    # Mock LLM might return names instead of emails - validation should fix it
    llm.set_raw_response('{"results": ["John Smith", "Jane Doe", "valid@example.com"]}')
    
    agent = AnonymizationAgent(llm)
    ctx = AnonymizationContext(job_id="test", llm_client=llm)
    
    result = agent.anonymize_column(
        ctx,
        table="Customers",
        column="Email",
        data_type="nvarchar",
        sensitivity="Email",
        strategy="LLM Anonymize",
        values=["alice@old.com", "bob@old.com", "charlie@old.com"],
    )
    
    assert len(result) == 3
    
    # All results must be valid emails
    for email in result:
        assert isinstance(email, str)
        assert "@" in email
        assert EMAIL_RE.match(email), f"Anonymized email '{email}' is not valid"


def test_llm_anonymization_preserves_valid_emails():
    """When LLM returns valid emails, they should be preserved."""
    llm = MockLLMClient()
    
    # LLM returns valid emails
    llm.set_raw_response('{"results": ["john.doe@example.com", "jane.smith@company.org"]}')
    
    agent = AnonymizationAgent(llm)
    ctx = AnonymizationContext(job_id="test", llm_client=llm)
    
    result = agent.anonymize_column(
        ctx,
        table="Customers",
        column="Email",
        data_type="nvarchar",
        sensitivity="Email",
        strategy="LLM Anonymize",
        values=["alice@old.com", "bob@old.com"],
    )
    
    assert len(result) == 2
    assert result[0] == "john.doe@example.com"
    assert result[1] == "jane.smith@company.org"


def test_email_column_name_detection():
    """Email validation should trigger for columns with 'email' in name."""
    llm = MockLLMClient()
    
    # Return invalid data
    llm.set_raw_response('{"results": ["Not An Email"]}')
    
    agent = AnonymizationAgent(llm)
    ctx = AnonymizationContext(job_id="test", llm_client=llm)
    
    # Column name contains "email" (case insensitive)
    result = agent.anonymize_column(
        ctx,
        table="Users",
        column="user_email",
        data_type="varchar",
        sensitivity="Contact Info",
        strategy="LLM Anonymize",
        values=["test@example.com"],
    )
    
    # Should be fixed to a valid email
    assert len(result) == 1
    assert EMAIL_RE.match(result[0])


def test_none_values_preserved_in_email_validation():
    """None/empty values should be preserved during validation."""
    ctx = MaskingContext("job1", generate_salt(), generate_token_key())
    
    # Test with None
    result = mask_value(None, "Fake Email", "Email", ctx)
    assert result is None
    
    # Test with empty list validation
    validated = _validate_email_format([], "Email")
    assert validated == []


def test_email_determinism_in_anonymization():
    """Same email should produce same anonymized email within a job."""
    llm = MockLLMClient()
    llm.set_raw_response('{"results": ["john.doe@example.com"]}')
    
    agent = AnonymizationAgent(llm)
    ctx = AnonymizationContext(job_id="test", llm_client=llm)
    
    # First call
    result1 = agent.anonymize_column(
        ctx,
        table="Customers",
        column="Email",
        data_type="nvarchar",
        sensitivity="Email",
        strategy="LLM Anonymize",
        values=["alice@old.com"],
    )
    
    # Second call with same value - should use cache
    llm.set_raw_response('{"results": ["different@example.com"]}')
    result2 = agent.anonymize_column(
        ctx,
        table="Customers",
        column="Email",
        data_type="nvarchar",
        sensitivity="Email",
        strategy="LLM Anonymize",
        values=["alice@old.com"],
    )
    
    # Should return cached result, not new LLM result
    assert result1[0] == result2[0]
