"""Puts the vision service on Hugging Face as a PRIVATE Space. Run again to update it.

Needs: pip install huggingface_hub, and a write token in HF_TOKEN.
Use: python space/deploy.py <account>/womirror-vision
"""

import sys
from pathlib import Path

from huggingface_hub import CommitOperationAdd, HfApi

HERE = Path(__file__).parent
FILES = {
    "README.md": HERE / "README.md",
    "app.py": HERE / "app.py",
    "requirements.txt": HERE / "requirements.txt",
    "main.py": HERE.parent / "main.py",
    "detector.py": HERE.parent / "detector.py",
}

if __name__ == "__main__":
    repo = sys.argv[1]
    api = HfApi()
    if not api.repo_exists(repo, repo_type="space"):
        api.create_repo(
            repo, repo_type="space", space_sdk="gradio", space_hardware="zero-a10g", private=True
        )
    if not api.repo_info(repo, repo_type="space").private:
        sys.exit("STOPPED: this Space is public. Make it private first.")
    api.create_commit(
        repo,
        [CommitOperationAdd(name, str(path)) for name, path in FILES.items()],
        commit_message="Update vision service",
        repo_type="space",
    )
    print(f"Sent to https://huggingface.co/spaces/{repo}")
