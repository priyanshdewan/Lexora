from pathlib import Path
from typing import Optional

from app.config import Settings


class ObjectStore:
    """Stores raw legal PDFs in S3/MinIO or local filesystem fallback."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self.backend = settings.object_storage_backend
        self.local_root = Path(settings.object_storage_path)
        if self.backend == "local":
            self.local_root.mkdir(parents=True, exist_ok=True)

    def put_bytes(self, key: str, data: bytes, content_type: str = "application/pdf") -> str:
        safe_key = key.lstrip("/").replace("..", "")
        if self.backend == "s3":
            import boto3

            client = boto3.client(
                "s3",
                endpoint_url=self.settings.s3_endpoint_url,
                aws_access_key_id=self.settings.s3_access_key,
                aws_secret_access_key=self.settings.s3_secret_key,
            )
            client.put_object(
                Bucket=self.settings.s3_bucket,
                Key=safe_key,
                Body=data,
                ContentType=content_type,
            )
            return f"s3://{self.settings.s3_bucket}/{safe_key}"

        dest = self.local_root / safe_key
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(data)
        return str(dest)

    def get_bytes(self, key: str) -> Optional[bytes]:
        safe_key = key.lstrip("/").replace("..", "")
        if self.backend == "s3":
            import boto3

            client = boto3.client(
                "s3",
                endpoint_url=self.settings.s3_endpoint_url,
                aws_access_key_id=self.settings.s3_access_key,
                aws_secret_access_key=self.settings.s3_secret_key,
            )
            obj = client.get_object(Bucket=self.settings.s3_bucket, Key=safe_key)
            return obj["Body"].read()

        dest = self.local_root / safe_key
        if not dest.exists():
            return None
        return dest.read_bytes()
