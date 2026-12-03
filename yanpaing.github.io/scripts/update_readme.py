#!/usr/bin/env python3
"""Update the README blog-post listing from Jekyll post files."""

import csv
import json
import re
import sys
from datetime import date
from pathlib import Path
from urllib.parse import quote


START_MARKER = "<!-- START_POSTS -->"
END_MARKER = "<!-- END_POSTS -->"
POST_FILENAME = re.compile(r"^\d{4}-\d{2}-\d{2}-(.+)\.md$")


def unquote_yaml_scalar(value):
    value = value.strip()
    if value.startswith('"') and value.endswith('"'):
        return json.loads(value)
    if value.startswith("'") and value.endswith("'"):
        return value[1:-1].replace("''", "'")
    return value


def front_matter_fields(post_path):
    content = post_path.read_text(encoding="utf-8")
    match = re.match(r"\A---\s*\r?\n(.*?)\r?\n---(?:\s*\r?\n|\Z)", content, re.DOTALL)
    if not match:
        raise ValueError(f"{post_path.name} has no valid YAML front matter.")

    fields = {}
    for key in ("title", "date", "categories"):
        field = re.search(
            rf"^{key}:\s*(.*?)\s*$", match.group(1), re.MULTILINE
        )
        if field:
            fields[key] = field.group(1)

    if "title" not in fields or "date" not in fields:
        raise ValueError(f"{post_path.name} must define title and date.")

    title = unquote_yaml_scalar(fields["title"])
    post_date = unquote_yaml_scalar(fields["date"])[:10]
    try:
        parsed_date = date.fromisoformat(post_date)
    except ValueError as error:
        raise ValueError(f"{post_path.name} has an invalid date: {post_date}") from error

    categories = []
    raw_categories = fields.get("categories", "").strip()
    if raw_categories.startswith("[") and raw_categories.endswith("]"):
        values = next(csv.reader([raw_categories[1:-1]], skipinitialspace=True))
        categories = [unquote_yaml_scalar(value) for value in values if value.strip()]
    elif raw_categories:
        categories = [unquote_yaml_scalar(raw_categories)]

    slug_match = POST_FILENAME.match(post_path.name)
    if not slug_match:
        raise ValueError(f"{post_path.name} does not follow Jekyll's dated post filename format.")

    return title, parsed_date, slug_match.group(1), categories


def config_value(config_text, key, default=""):
    match = re.search(rf"^{re.escape(key)}:\s*(.*?)\s*$", config_text, re.MULTILINE)
    return unquote_yaml_scalar(match.group(1)) if match else default


def post_url(site_url, baseurl, permalink, post_date, slug, categories):
    values = {
        "categories": "/".join(categories),
        "year": f"{post_date.year:04d}",
        "month": f"{post_date.month:02d}",
        "day": f"{post_date.day:02d}",
        "title": slug,
    }
    rendered = re.sub(
        r":([a-z]+)",
        lambda match: values.get(match.group(1), match.group(0)),
        permalink,
    )
    path = "/" + "/".join(part for part in rendered.split("/") if part)
    if permalink.endswith("/"):
        path += "/"
    path = quote(path, safe="/")
    prefix = f"/{baseurl.strip('/')}" if baseurl.strip("/") else ""
    return f"{site_url.rstrip('/')}{prefix}{path}"


def render_posts(repo_root):
    posts_dir = repo_root / "_posts"
    config_text = (repo_root / "_config.yml").read_text(encoding="utf-8")
    site_url = config_value(config_text, "url")
    baseurl = config_value(config_text, "baseurl")
    permalink = config_value(
        config_text, "permalink", "/:categories/:year/:month/:day/:title/"
    )
    if not site_url:
        raise ValueError("_config.yml must define the site's url.")

    posts = []
    for post_path in posts_dir.rglob("*.md"):
        title, post_date, slug, categories = front_matter_fields(post_path)
        url = post_url(site_url, baseurl, permalink, post_date, slug, categories)
        posts.append((post_date, post_path.name, title, url))
    posts.sort(key=lambda post: (post[0], post[1]), reverse=True)

    lines = [f"**Total posts: {len(posts)}**", ""]
    for post_date, _, title, url in posts[:5]:
        lines.append(f"- [{title}]({url}) - {post_date.isoformat()}")
    if not posts:
        lines.append("_No blog posts yet._")
    return "\n".join(lines)


def update_readme(repo_root):
    readme_path = repo_root / "README.md"
    readme = readme_path.read_text(encoding="utf-8")
    if readme.count(START_MARKER) != 1 or readme.count(END_MARKER) != 1:
        raise ValueError("README.md must contain exactly one START_POSTS and END_POSTS marker.")

    start = readme.index(START_MARKER) + len(START_MARKER)
    end = readme.index(END_MARKER)
    if start > end:
        raise ValueError("README.md post markers are in the wrong order.")
    updated = readme[:start] + "\n" + render_posts(repo_root) + "\n" + readme[end:]
    if updated != readme:
        readme_path.write_text(updated, encoding="utf-8")
        print("Updated README.md.")
    else:
        print("README.md is already up to date.")


def main():
    repo_root = Path(__file__).resolve().parents[1]
    update_readme(repo_root)


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError) as error:
        print(f"Error: {error}", file=sys.stderr)
        sys.exit(1)
