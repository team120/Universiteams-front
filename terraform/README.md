# Deployment (Vercel)

The frontend is hosted on Vercel's Hobby plan. Terraform manages the Vercel project:

- the link to this repository, which gives each pull request a preview, with fork protection;
- Standard Protection, so previews need a Vercel login while the production domains stay public;
- the domains: `www.universiteams.com` serves the app, and `universiteams.com` redirects to it with a 308. `www` is the API's only CORS origin;
- the environment variables of production and previews (`env.tf`);
- Web Analytics. Speed Insights isn't included: Vercel's API only turns it on for Pro and Enterprise.

The state lives in the API's OCI bucket, `universiteams-tfstate`, under its own key.

Outside Terraform:

- the Vercel account and its tokens;
- the DNS records, at Porkbun until [team120/Universiteams#301](https://github.com/team120/Universiteams/issues/301) moves them to Cloudflare;
- the GitHub `production` environment.

How each change reaches Vercel:

| Event | Result |
| :---- | :----- |
| Push to a pull request's branch | A preview, built by Vercel's Git integration, behind a Vercel login |
| Merge to `main` | Nothing: `vercel.json` turns off Git deployments of `main` |
| Stable tag `vX.Y.Z` | CD (`.github/workflows/cd.yml`) builds and deploys production |
| Prerelease tag (`v1.1.0-rc.1`) | Nothing |

## 1. Vercel account and GitHub app

1. Sign up at [vercel.com](https://vercel.com) with GitHub, on the Hobby plan.
2. Install the Vercel GitHub app on the `team120` organization, under **Only select repositories** → `Universiteams-front`. An organization owner has to approve it. Terraform can't link the project to the repository without it.

## 2. Tokens

Under **Account Settings** → **Tokens**, create two tokens, each scoped to your Hobby team with an expiration date:

- `universiteams-terraform` for Terraform on your machine. It goes in `terraform/.env` (step 3).
- `universiteams-cd` for CD. It goes in `terraform/production.env`, which step 6 uploads to GitHub.

Both files are gitignored. Their templates are `.env.example` and `production.env.example`.

A Hobby token can't be limited to one project: either one can deploy and change anything in the account. Keep the CD token only in `production.env` and the `production` environment.

## 3. Init

The state backend uses the OCI CLI config from the API's runbook ([team120/Universiteams, `terraform/README.md`, step 1](https://github.com/team120/Universiteams/blob/main/terraform/README.md#1-oci-cli-and-api-key)).

```bash
cd terraform
cp backend.hcl.example backend.hcl # set the namespace from `oci os ns get`
cp .env.example .env && chmod 600 .env # set VERCEL_API_TOKEN to the Terraform token
set -a && . ./.env && set +a
terraform init -backend-config=backend.hcl
```

`backend.hcl` and `.env` are gitignored. No `terraform.tfvars` is needed: the variables default to production's values.

`vercel_team_id` in `locals.tf` is the Hobby team that owns the project. A different account must change it to its own team ID (**Settings** → **General** in Vercel).

In every new shell, load `.env` again with `set -a && . ./.env && set +a` before running Terraform.

## 4. Plan and apply

```bash
terraform plan
```

A correct first plan says `Plan: 5 to add, 0 to change, 0 to destroy.` and creates only:

- `vercel_project.web`;
- `vercel_project_domain.www` and `vercel_project_domain.apex`;
- `vercel_project_environment_variables.web`;
- `vercel_project_web_analytics.web`.

```bash
terraform apply
terraform plan # No changes.
```

Creating the project doesn't deploy anything.

**Don't push to any pull request's branch until production has a deployment.** Vercel always makes a new project's first deployment production, whatever its branch. That's how a release branch's build took `www` on 2026-12-08. Deploy production first:
- For a new project, that's the first release (step 7).
- For a recreated one, run CD on the latest tag: **Actions** → **CD** → **Run workflow**, with the tag under **Use workflow from**.

If it happens anyway, the next release replaces that deployment, and later pushes build previews again.

## 5. DNS at Porkbun

In Vercel, open the project → **Settings** → **Domains**. Until the DNS points at Vercel, each domain shows **Invalid Configuration** and the record it needs:

- an A record for the apex;
- a CNAME for `www`.

Both values belong to this project, so copy them from the card rather than from older guides.

In Porkbun, open **Domain Management** → `universiteams.com` → **DNS**:

1. Delete the parking records for the apex and `www`, which point at `uixie.porkbun.com`. The wildcard `*` can stay: it doesn't answer for names that have records of their own.
2. Create the apex A record and the `www` CNAME with Vercel's values. Don't create an AAAA record for the apex.

Check that both answer with the values on the card. Vercel then marks the domains **Valid Configuration** and issues their certificates:

```bash
dig +short universiteams.com A
dig +short www.universiteams.com CNAME
```

If a card asks for a TXT record on `_vercel.universiteams.com` instead, another Vercel account still holds the domain. On 2026-12-08 the older account still held it, and until verification Vercel served that account's expired certificate. To verify:

1. In Porkbun, add each `vc-domain-verify=…` value from the cards as its own TXT record with **Host** `_vercel`. Keep both records afterwards.
2. Check that both values answer, then ask Vercel to verify, from `terraform/` with `.env` loaded:

```bash
dig +short _vercel.universiteams.com TXT
for d in universiteams.com www.universiteams.com; do
  curl -s -X POST -H "Authorization: Bearer $VERCEL_API_TOKEN" \
    "https://api.vercel.com/v9/projects/$(terraform output -raw project_id)/domains/$d/verify?teamId=$(terraform output -raw team_id)" |
    jq -c '{name, verified}'
done
```

Then add both values to [team120/Universiteams#301](https://github.com/team120/Universiteams/issues/301) (AC5) as `frontend_apex_ipv4` and `frontend_www_cname`.

## 6. GitHub `production` environment and release tags

CD deploys from the `production` environment, which only accepts `v*` tags:

```bash
repo=team120/Universiteams-front
gh api -X PUT "repos/$repo/environments/production" \
  -F 'deployment_branch_policy[protected_branches]=false' \
  -F 'deployment_branch_policy[custom_branch_policies]=true'
gh api -X POST "repos/$repo/environments/production/deployment-branch-policies" -f name='v*' -f type=tag
cp production.env.example production.env && chmod 600 production.env # set VERCEL_TOKEN to the CD token
gh secret set --env production -R "$repo" -f production.env
gh variable set VERCEL_ORG_ID --env production -R "$repo" --body "$(terraform output -raw team_id)"
gh variable set VERCEL_PROJECT_ID --env production -R "$repo" --body "$(terraform output -raw project_id)"
```

A tag runs the `cd.yml` of the commit it points at, with the token. Anyone who can push could tag a commit whose `cd.yml` they changed, so only admins may create, move or delete `v*` tags (5 is the admin role):

```bash
gh api -X POST "repos/$repo/rulesets" --input - <<'EOF'
{
  "name": "release tags",
  "target": "tag",
  "enforcement": "active",
  "conditions": { "ref_name": { "include": ["refs/tags/v*"], "exclude": [] } },
  "rules": [{ "type": "creation" }, { "type": "update" }, { "type": "deletion" }],
  "bypass_actors": [{ "actor_id": 5, "actor_type": "RepositoryRole", "bypass_mode": "always" }]
}
EOF
```

## 7. Releases and rollbacks

To release, tag a commit on `main` that passed CI. `package.json`'s `version` should match the tag.

```bash
git switch main && git pull
git tag -a v1.0.0 -m v1.0.0
git push origin v1.0.0
```

For that tag, CD:

1. pulls the production settings and variables;
2. builds on the runner;
3. uploads the build;
4. checks that `https://www.universiteams.com/projects` answers.

To roll back, open **Actions** → **CD** → **Run workflow** and pick the previous tag under **Use workflow from**. CD builds and deploys that tag again.

## Previews

- **Where:** the Vercel bot links each pull request's preview in the pull request.
- **Who can open them:** only the account owner. They're behind a Vercel login, and Hobby has one member.
- **Forks:** a pull request from a fork waits for the owner's approval before it builds.
- **The API:** previews call `/api` on their own host, and `next.config.js` forwards it to the production API (`BACKEND_PROXY_TARGET`). Logging in works, but whatever you do there changes production data.

  Once the QA environment exists ([team120/Universiteams#302](https://github.com/team120/Universiteams/issues/302)), point previews at the QA API instead.

## Day 2

- **Variables:**
  1. Change them in `env.tf` or with `-var`, then apply.
  2. `NEXT_PUBLIC_*` values are inlined at build time. Production picks up a change with the next release, or with a CD run on the current tag.
- **Tokens:**
  1. Before a token expires, create a new one.
  2. Put it in `.env` or `production.env`. For the CD token, upload it again with `gh secret set --env production -R team120/Universiteams-front -f production.env`.
  3. Delete the old token.
- **Recreating the project**, for example after it's deleted in the dashboard and applied again:
  - Update the `www` CNAME at Porkbun and in #301: its target belongs to each project.
  - If the domains needed TXT verification, replace the `_vercel` codes: new ones are issued too.
  - Set `VERCEL_PROJECT_ID` again (step 6).
  - Run CD on the latest tag before pushing to any pull request's branch (step 4).
- **Tests:** `terraform test` runs the configuration against a mocked provider. It checks the project, the protection, the domains and the variables of each environment, and needs no credentials. CI runs it with `fmt -check` and `validate`.
- **Leaving Vercel:** the app uses no Vercel-only runtime feature. Only `<Analytics />` and `<SpeedInsights />` in `src/app/layout.tsx` would need replacing.
