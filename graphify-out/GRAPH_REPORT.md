# Graph Report - app  (2026-12-06)

## Corpus Check
- Corpus is ~7,689 words - fits in a single context window. You may not need a graph.

## Summary
- 90 nodes · 240 edges · 12 communities (10 shown, 2 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 2 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- App Module 0
- App Module 1
- App Module 2
- App Module 3
- App Module 4
- App Module 5
- App Module 6
- App Module 7
- App Module 8
- App Module 9
- App Module 10
- App Module 11

## God Nodes (most connected - your core abstractions)
1. `CaseStudy()` - 15 edges
2. `WorkType()` - 13 edges
3. `Home()` - 9 edges
4. `Work()` - 9 edges
5. `Footer()` - 8 edges
6. `Navigation()` - 8 edges
7. `IntroGradient()` - 6 edges
8. `WorkCard()` - 6 edges
9. `createGradient()` - 6 edges
10. `createStaticGradient()` - 6 edges

## Surprising Connections (you probably didn't know these)
- `ProjectPage()` --calls--> `CaseStudy()`  [EXTRACTED]
  work/[slug]/page.tsx → components/CaseStudy.tsx
- `Home()` --calls--> `createScene()`  [EXTRACTED]
  components/Home.tsx → lib/scene.ts
- `Page()` --calls--> `Home()`  [EXTRACTED]
  page.tsx → components/Home.tsx
- `WorkPage()` --calls--> `Work()`  [EXTRACTED]
  work/page.tsx → components/Work.tsx
- `CaseStudy()` --calls--> `formatProjectDate()`  [EXTRACTED]
  components/CaseStudy.tsx → lib/caseStudies.ts

## Import Cycles
- None detected.

## Communities (12 total, 2 thin omitted)

### Community 0 - "App Module 0"
Cohesion: 0.15
Nodes (15): CaseStudyProject, CaseStudySlice, getAllProjectSlugs(), getProjectBySlug(), getRelatedProjects(), MediaImage, MediaSliceItem, projects (+7 more)

### Community 1 - "App Module 1"
Cohesion: 0.44
Nodes (9): CaseStudy(), AudioPlayer(), AutoplayVideo(), ProjectGallery(), renderSpans(), RevealImage(), RichText(), VimeoEmbed() (+1 more)

### Community 2 - "App Module 2"
Cohesion: 0.54
Nodes (6): IntroGradient(), createGradient(), createStaticGradient(), loadShaders(), rgb(), setupProgram()

### Community 3 - "App Module 3"
Cohesion: 0.39
Nodes (4): items, WorkFilters(), lines, WorkIntro()

### Community 4 - "App Module 4"
Cohesion: 0.38
Nodes (4): ProjectShowcase(), navigation, palettes, projects

### Community 5 - "App Module 5"
Cohesion: 0.52
Nodes (4): Footer(), Hero(), Home(), Page()

### Community 6 - "App Module 6"
Cohesion: 0.71
Nodes (3): WorkCard(), WorkCollections(), WorkType()

### Community 7 - "App Module 7"
Cohesion: 0.33
Nodes (3): japanese, metadata, roobert

### Community 8 - "App Module 8"
Cohesion: 0.50
Nodes (3): Work(), metadata, WorkPage()

### Community 10 - "App Module 10"
Cohesion: 0.83
Nodes (3): Clocks(), Content(), Navigation()

## Knowledge Gaps
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `CaseStudy()` connect `App Module 1` to `App Module 0`, `App Module 2`, `App Module 5`, `App Module 6`, `App Module 10`, `App Module 11`?**
  _High betweenness centrality (0.048) - this node is a cross-community bridge._
- **Why does `Navigation()` connect `App Module 10` to `App Module 8`, `App Module 1`, `App Module 3`, `App Module 5`?**
  _High betweenness centrality (0.039) - this node is a cross-community bridge._
- **Why does `WorkType()` connect `App Module 6` to `App Module 1`, `App Module 3`, `App Module 4`, `App Module 5`, `App Module 11`?**
  _High betweenness centrality (0.038) - this node is a cross-community bridge._