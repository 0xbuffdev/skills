# 0xBUFF Agent Skills

A collection of self-contained [Agent Skills](https://agentskills.io) for building with 0xBUFF technologies. Each skill supplies the instructions, working examples, and local resources needed by a coding agent. Skills are installed individually from this repository.

## Skills

| Skill | Purpose | Install |
| --- | --- | --- |
| [Assay](skills/assay/SKILL.md) | Define, evaluate, validate, and integrate technical assessments. | `npx skills add https://github.com/0xbuffdev/skills --skill assay` |
| [Preceptor](skills/preceptor/SKILL.md) | Plan instruction and integrate scoped model assistance, memory and committed summaries. | `npx skills add https://github.com/0xbuffdev/skills --skill preceptor` |
| [Retention](skills/retention/SKILL.md) | Schedule reviews, reconcile learning history and evaluate advisory candidate readiness. | `npx skills add https://github.com/0xbuffdev/skills --skill retention` |
| [Throughline](skills/throughline/SKILL.md) | Author, compile, validate, and embed step-by-step Throughline visualizations. | `npx skills add https://github.com/0xbuffdev/skills --skill throughline` |

### Assay

Assay compares technical evidence against explicit, versioned criteria and returns reproducible findings. Use it to check results in assessment systems, engineering exercises and other tools.

Install the skill:

```sh
npx skills add https://github.com/0xbuffdev/skills --skill assay
```

Install the runtime separately in the consuming project:

```sh
npm install @0xbuff/assay
```

The skill targets `@0xbuff/assay@0.0.2` (Node.js 24+ ESM, schema 4). Its local references and runnable examples cover evaluation, observation acquisition, protected expectations and public projection. See [the skill](skills/assay/SKILL.md) and [Assay documentation](https://docs.0xbuff.com/docs/assay).

### Preceptor

Preceptor selects instructional strategies and coordinates optional model assistance. Install the skill:

```sh
npx skills add https://github.com/0xbuffdev/skills --skill preceptor
```

Install the runtime in the consuming project:

```sh
npm install @0xbuff/preceptor
```

The skill targets `@0xbuff/preceptor@0.0.2` (Node.js 24+ ESM). Its references and examples cover model-free planning, scoped ports, narrative memory and committed host feedback. See [the skill](skills/preceptor/SKILL.md) and [Preceptor documentation](https://docs.0xbuff.com/docs/preceptor).

### Retention

Retention calculates review dates and ranks due concepts from learning observations. It can also evaluate candidate readiness from independently admitted credited evidence.

Install the skill:

```sh
npx skills add https://github.com/0xbuffdev/skills --skill retention
```

Install the runtime in the consuming project:

```sh
npm install @0xbuff/retention
```

The skill targets `@0xbuff/retention@0.0.2` (Node.js 24+ ESM; compatible ES2022 browser builds). Its references and examples cover policies, event replay, due ranking and advisory readiness. See [the skill](skills/retention/SKILL.md) and [Retention documentation](https://docs.0xbuff.com/docs/retention).

### Throughline

Install the skill for your coding agent:

```sh
npx skills add https://github.com/0xbuffdev/skills --skill throughline
```

In projects that use Throughline, install its runtime separately:

```sh
npm install @0xbuff/throughline
```

The skill targets `@0xbuff/throughline@0.0.2`; the interactive player additionally requires React 19 and React DOM 19. Its bundled examples, reference guides, and validation script are under [`skills/throughline/`](skills/throughline/SKILL.md).

## Repository layout

```text
.
├── AGENTS.md                 # Repository-wide instructions
├── README.md                 # Human-readable skill catalog
├── skills/
│   ├── assay/
│   │   ├── SKILL.md
│   │   ├── references/
│   │   └── assets/
│   ├── preceptor/
│   │   ├── SKILL.md
│   │   ├── references/
│   │   └── assets/
│   ├── retention/
│   │   ├── SKILL.md
│   │   ├── references/
│   │   └── assets/
│   └── throughline/
│       ├── SKILL.md          # Required skill entry point
│       ├── references/       # Detailed usage guides, read as needed
│       ├── scripts/          # Reusable validation helper
│       └── assets/           # Complete runnable diagrams
├── evals/                    # Task scenarios for individual skills
├── scripts/                  # Repository-level quality checks
└── .github/workflows/        # CI checks and installation tests
```

Future skills belong in `skills/<skill-name>/` with their own `SKILL.md`. Add only the `references/`, `scripts/`, or `assets/` directories that the skill actually needs. Do not place another skill's supporting resources in a shared folder.

## Versioning

Each skill has an **independent semantic version** in the quoted `metadata.version` field of its `SKILL.md`. A change inside a skill directory requires a version increase. The repository's version check enforces this in pull requests.

After a release is reviewed and merged, a tag such as `throughline-v0.3.0` may be created for the corresponding released skill version. To install a tagged revision once that tag exists:

```sh
npx skills add 0xbuffdev/skills@throughline-v0.3.0 --skill throughline
```

A tag in these examples is a naming convention, not a claim that it has been published.

## Contributing

Read [`AGENTS.md`](AGENTS.md) before changing the repository. Changes go through a dedicated branch and pull request. The general checks validate every skill; domain-specific smoke checks verify working examples where an executable runtime exists. The prompt fixtures in evals/ describe expected agent behavior for manual or external evaluation; the structural checks do not execute a model.
