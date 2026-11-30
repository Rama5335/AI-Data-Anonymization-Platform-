"""Create test user account for instructor testing.

Username: Test öğrenci
Password: Test1234
Role: user (normal user)
Active: Yes
"""

import os
import sys
from pathlib import Path

# Add backend to path
backend_dir = Path(__file__).parent.parent
sys.path.insert(0, str(backend_dir))

from sqlalchemy import select

from app.database.session import session_scope
from app.models.entities import User
from app.security.passwords import hash_password


def create_test_user():
    """Create the test user account."""
    username = "Test öğrenci"
    password = "Test1234"
    
    with session_scope() as session:
        # Check if user already exists
        existing = session.execute(
            select(User).where(User.username == username)
        ).scalar_one_or_none()
        
        if existing:
            print(f"User '{username}' already exists.")
            print(f"  ID: {existing.id}")
            print(f"  Role: {existing.role}")
            print(f"  Active: {existing.is_active}")
            
            # Update password if needed
            from app.security.passwords import verify_password
            if not verify_password(password, existing.password_hash):
                existing.password_hash = hash_password(password)
                session.commit()
                print(f"  Password updated to: Test1234")
            else:
                print(f"  Password already correct")
            
            return existing.id
        
        # Create new user
        user = User(
            username=username,
            password_hash=hash_password(password),
            is_active=True,
            role="user",
        )
        session.add(user)
        session.commit()
        session.refresh(user)
        
        print(f"Test user created successfully!")
        print(f"  Username: {username}")
        print(f"  Password: Test1234")
        print(f"  ID: {user.id}")
        print(f"  Role: {user.role}")
        print(f"  Active: {user.is_active}")
        
        return user.id


if __name__ == "__main__":
    try:
        create_test_user()
    except Exception as e:
        print(f"Error creating test user: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
