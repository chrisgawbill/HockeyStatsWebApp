# Feature README template

Each `react/src/features/<feature>/README.md` (and `react/src/app/README.md`)
holds that folder's detail next to its code. The rules every folder follows are
on the [rules page](architecture.md); dated Product Owner decisions are in
[decisions](decisions/README.md). Copy this outline:

```markdown
# <feature>

**Owns:** What the feature is responsible for, in user terms.

**Routes:** Paths it renders, or "none" with where it shows instead.

**Used by other code:** The pieces other folders import, and who imports them.

**Uses:** Other features and shared code it relies on.

**Data:** Its `api/` modules and the endpoints they call; storage it keeps.

**Decisions:** Links to the decision files that shape it (omit when none).

## Behavior notes

### <Topic> (<ticket ID>)

Current behavior a reader needs before changing the feature: what happens,
which file decides it, and the edge cases. Ticket IDs belong here, not on the
rules page.
```

When a ticket changes a feature, update its README in the same pull request.
