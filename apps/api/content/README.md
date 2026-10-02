# Content

## `project-overrides.json`

Optional per-repository adjustments applied on top of what GitHub returns for repositories carrying
the configured topic (`GITHUB_TOPIC`, default `portfolio`). The file is bundled with the API and
validated at startup: an invalid file stops the server with a list of the offending paths.

Keys are repository names. Every field is optional, and unknown fields are rejected.

| Field         | Type                            | Effect                                                  |
| ------------- | ------------------------------- | ------------------------------------------------------- |
| `description` | `{ "es"?: ..., "en"?: ... }`    | Replaces the GitHub description for that language only. |
| `homepageUrl` | `string` (http/https) or `null` | Replaces the GitHub homepage; `null` removes it.        |
| `order`       | number                          | Lower comes first; projects without it come last.       |
| `hidden`      | boolean                         | `true` removes the project from the list.               |

A language without an override falls back to the GitHub description. Projects without an `order` are
sorted by stars, then by most recent push.

```json
{
  "my-repo": {
    "description": {
      "es": "Descripción en español",
      "en": "English description"
    },
    "homepageUrl": "https://example.com",
    "order": 1
  },
  "old-experiment": { "hidden": true }
}
```
