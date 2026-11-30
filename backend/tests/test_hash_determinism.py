"""Hash strategy determinism and safety tests.

Tests specifically for the Hash strategy fix to ensure:
1. Salt is securely generated and persisted per job
2. HMAC remains deterministic across batches
3. PK/FK referential integrity is preserved
4. Output fits NVARCHAR(30) constraint
"""

import pytest

from app.agents.masking import (
    MaskingContext,
    generate_salt,
    generate_token_key,
    mask_value,
)
from app.agents.masking_orchestrator import MaskingOrchestrator
from app.database.session import session_scope
from app.models import Base
from app.models.entities import (
    Approval,
    ClassificationResult,
    Connection,
    DiscoveredColumn,
    DiscoveredForeignKey,
    DiscoveredTable,
    Job,
    MaskingJob,
    Server,
    User,
)


@pytest.fixture
def test_env(monkeypatch, tmp_path):
    """Set up a clean test environment."""
    db = tmp_path / "hash_test.db"
    monkeypatch.setenv("DATABASE_URL", f"sqlite+pysqlite:///{db}")
    monkeypatch.setenv("JWT_SECRET_KEY", "x" * 40)
    monkeypatch.setenv("CREDENTIAL_ENCRYPTION_KEY", "O7ZpK9d3v8s2eRfTjYwHxLqBnVcMgUaI0pEhKlS9XzAo=")
    from app.core import config as cfg
    from app.database import session as sess

    cfg.get_settings.cache_clear()
    sess.get_engine.cache_clear()
    sess.get_session_factory.cache_clear()
    Base.metadata.create_all(sess.get_engine())


# ---------------------------------------------------------------------------
# Salt generation and persistence
# ---------------------------------------------------------------------------


def test_salt_is_generated_securely(test_env):
    """Salt generation produces 32-byte random values."""
    salt1 = generate_salt()
    salt2 = generate_salt()
    assert len(salt1) == 32
    assert len(salt2) == 32
    assert salt1 != salt2  # Extremely unlikely to be equal


def test_salt_is_encrypted_at_rest(test_env):
    """Salt is stored encrypted in the database."""
    with session_scope() as session:
        user = User(username="u", password_hash="!hash")
        session.add(user)
        session.flush()
        server = Server(name="s", host="h", port=1433, auth_type="sql")
        session.add(server)
        session.flush()
        conn = Connection(
            server_id=server.id, database_name="d", encrypted_connection_string="!x"
        )
        session.add(conn)
        session.flush()
        job = Job(
            connection_id=conn.id,
            requested_by_user_id=user.id,
            status="running",
            workflow_state={},
        )
        session.add(job)
        session.flush()
        job_id = job.id

        orch = MaskingOrchestrator(session)
        orch.prepare(job_id)

        # Check the MaskingJob record
        masking_job = (
            session.query(MaskingJob).filter_by(job_id=job_id).one()
        )
        # Salt should be encrypted (binary blob, not plaintext)
        assert isinstance(masking_job.salt_encrypted, bytes)
        assert len(masking_job.salt_encrypted) > 32  # Fernet adds overhead
        assert isinstance(masking_job.token_key_encrypted, bytes)


def test_salt_persists_across_load_calls(test_env):
    """Same job_id always returns the same salt."""
    with session_scope() as session:
        user = User(username="u", password_hash="!hash")
        session.add(user)
        session.flush()
        server = Server(name="s", host="h", port=1433, auth_type="sql")
        session.add(server)
        session.flush()
        conn = Connection(
            server_id=server.id, database_name="d", encrypted_connection_string="!x"
        )
        session.add(conn)
        session.flush()
        job = Job(
            connection_id=conn.id,
            requested_by_user_id=user.id,
            status="running",
            workflow_state={},
        )
        session.add(job)
        session.flush()
        job_id = job.id

        orch = MaskingOrchestrator(session)
        ctx1 = orch.prepare(job_id)
        ctx2 = orch.load(job_id)
        ctx3 = orch.load(job_id)

        # All three contexts must have identical salt
        assert ctx1.salt == ctx2.salt
        assert ctx2.salt == ctx3.salt


# ---------------------------------------------------------------------------
# HMAC determinism across batches
# ---------------------------------------------------------------------------


def test_hash_deterministic_within_job(test_env):
    """Same value produces same hash within a job."""
    ctx = MaskingContext("job1", generate_salt(), generate_token_key())
    
    # Hash the same value multiple times
    h1 = mask_value("123-45-6789", "Hash", "NationalID", ctx)
    h2 = mask_value("123-45-6789", "Hash", "NationalID", ctx)
    h3 = mask_value("123-45-6789", "Hash", "NationalID", ctx)
    
    assert h1 == h2 == h3


def test_hash_differs_across_jobs(test_env):
    """Same value produces different hash in different jobs."""
    value = "ABC-123-XYZ"
    
    ctx1 = MaskingContext("job1", generate_salt(), generate_token_key())
    ctx2 = MaskingContext("job2", generate_salt(), generate_token_key())
    
    h1 = mask_value(value, "Hash", "NationalID", ctx1)
    h2 = mask_value(value, "Hash", "NationalID", ctx2)
    
    # Different salts = different hashes
    assert h1 != h2


def test_hash_deterministic_across_simulated_batches(test_env):
    """Hash is deterministic even when called in separate batch operations."""
    salt = generate_salt()
    token_key = generate_token_key()
    
    # Simulate batch 1
    ctx_batch1 = MaskingContext("job1", salt, token_key)
    value1 = "NATIONAL-ID-001"
    hash_batch1 = mask_value(value1, "Hash", "NationalID", ctx_batch1)
    
    # Simulate batch 2 with same salt/key (same job)
    ctx_batch2 = MaskingContext("job1", salt, token_key)
    hash_batch2 = mask_value(value1, "Hash", "NationalID", ctx_batch2)
    
    # Must be identical across batches
    assert hash_batch1 == hash_batch2


# ---------------------------------------------------------------------------
# PK/FK referential integrity
# ---------------------------------------------------------------------------


def test_pk_fk_hash_consistency(test_env):
    """PK and FK get the same hash for the same value."""
    ctx = MaskingContext("job1", generate_salt(), generate_token_key())
    
    customer_id = 42
    
    # Hash as PK
    pk_hash = mask_value(customer_id, "Hash", "CustomerId", ctx)
    
    # Hash as FK (same column name, should use cache)
    fk_hash = mask_value(customer_id, "Hash", "CustomerId", ctx)
    
    assert pk_hash == fk_hash


def test_pk_fk_same_value_same_hash_for_referential_integrity(test_env):
    """Same value produces same hash regardless of column name (for PK/FK integrity).
    
    The cache key includes the column name to optimize lookups, but the actual
    hash is deterministic based only on value + salt, ensuring PK/FK consistency.
    """
    ctx = MaskingContext("job1", generate_salt(), generate_token_key())
    
    value = 123
    
    h1 = mask_value(value, "Hash", "Id", ctx)
    h2 = mask_value(value, "Hash", "CustomerId", ctx)
    
    # Same value = same hash (critical for PK/FK referential integrity)
    # The column name is used for cache organization but not in the hash itself
    assert h1 == h2


# ---------------------------------------------------------------------------
# NVARCHAR(30) constraint
# ---------------------------------------------------------------------------


def test_hash_output_fits_nvarchar_30(test_env):
    """Hash output is exactly 30 characters."""
    ctx = MaskingContext("job1", generate_salt(), generate_token_key())
    
    test_values = [
        "123-45-6789",
        "ABC-123-DEF-456",
        "NATIONAL_ID_VERY_LONG_VALUE_123456789",
        "短い値",  # Short Unicode
        "a",
        "X" * 1000,  # Very long input
    ]
    
    for value in test_values:
        hashed = mask_value(value, "Hash", "NationalID", ctx)
        assert len(hashed) == 30, f"Hash of {value!r} has length {len(hashed)}, expected 30"
        # Verify it's hexadecimal
        assert all(c in "0123456789abcdef" for c in hashed), f"Hash {hashed!r} is not hex"


def test_hash_collision_resistance(test_env):
    """Different inputs produce different hashes (within reason)."""
    ctx = MaskingContext("job1", generate_salt(), generate_token_key())
    
    hashes = set()
    for i in range(1000):
        hashed = mask_value(f"VALUE_{i}", "Hash", "NationalID", ctx)
        hashes.add(hashed)
    
    # With 1000 unique inputs, we should have 1000 unique hashes
    # (collision probability is astronomically low with 120 bits)
    assert len(hashes) == 1000


# ---------------------------------------------------------------------------
# Integration with orchestrator
# ---------------------------------------------------------------------------


def test_orchestrator_hash_across_pk_fk(test_env):
    """Orchestrator propagates PK hash strategy to FK correctly."""
    with session_scope() as session:
        user = User(username="u", password_hash="!hash")
        session.add(user)
        session.flush()
        server = Server(name="s", host="h", port=1433, auth_type="sql")
        session.add(server)
        session.flush()
        conn = Connection(
            server_id=server.id, database_name="d", encrypted_connection_string="!x"
        )
        session.add(conn)
        session.flush()
        job = Job(
            connection_id=conn.id,
            requested_by_user_id=user.id,
            status="running",
            workflow_state={},
        )
        session.add(job)
        session.flush()
        job_id = job.id

        # Create Customers table with Id PK
        customers = DiscoveredTable(
            job_id=job_id,
            schema_name="dbo",
            table_name="Customers",
            object_type="BASE TABLE",
        )
        session.add(customers)
        session.flush()

        # Create Orders table
        orders = DiscoveredTable(
            job_id=job_id,
            schema_name="dbo",
            table_name="Orders",
            object_type="BASE TABLE",
        )
        session.add(orders)
        session.flush()

        # Customers.Id (PK)
        cust_id = DiscoveredColumn(
            table_id=customers.id,
            name="Id",
            ordinal_position=1,
            data_type="int",
            is_nullable=False,
            is_primary_key=True,
        )
        session.add(cust_id)
        session.flush()

        # Orders.CustomerId (FK)
        order_cust_id = DiscoveredColumn(
            table_id=orders.id,
            name="CustomerId",
            ordinal_position=1,
            data_type="int",
            is_nullable=False,
            is_primary_key=False,
        )
        session.add(order_cust_id)
        session.flush()

        # FK relationship
        fk = DiscoveredForeignKey(
            column_id=order_cust_id.id,
            fk_name="FK_Orders_Customers",
            referenced_schema="dbo",
            referenced_table="Customers",
            referenced_column="Id",
        )
        session.add(fk)
        session.flush()

        # Approve Customers.Id with Hash strategy
        cls = ClassificationResult(
            job_id=job_id,
            schema_name="dbo",
            table_name="Customers",
            column_name="Id",
            sensitivity="Identifier",
            confidence=0.9,
            reasoning="Primary key",
            suggested_strategy="Hash",
            attempts=1,
            ok=True,
        )
        session.add(cls)
        session.flush()

        approval = Approval(
            classification_result_id=cls.id,
            approved_by_user_id=user.id,
            decision="override",
            masking_strategy="Hash",
        )
        session.add(approval)
        session.commit()

        # Prepare and load
        orch = MaskingOrchestrator(session)
        orch.prepare(job_id)
        ctx = orch.load(job_id)

        # Mask the same customer ID in both tables
        customer_id = 42
        pk_hashed = orch.mask(ctx, "Customers", "Id", customer_id)
        fk_hashed = orch.mask(ctx, "Orders", "CustomerId", customer_id)

        # They must be identical
        assert pk_hashed == fk_hashed
        assert len(pk_hashed) == 30
