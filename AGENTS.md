# Engineering standards for React, TypeScript, Vite and Spring Boot 4

Apply these instructions to the entire repository, including existing code, tests, configuration, resources and documentation. Do not merely move files or describe proposed improvements: implement the requested changes and verify them. Preserve existing behaviour unless a change is explicitly requested. Ask before destructive or incompatible changes.

## Architecture
- Use a standard Vite React TypeScript SPA and Spring Boot 4 REST backend. React owns rendering and navigation; typed fetch calls use relative `/api` URLs. Use the Vite development proxy and same-origin production deployment. Use Spring Boot default static resource serving; no page-specific Java controllers or custom resource resolver. Prefer fragment routing for local applications when avoiding a server fallback; use a deliberate public routing/prerendering strategy for public SEO.
- Use `@RestController`, focused services, repositories for persistence, and `@RestControllerAdvice` in an advice package. Controllers handle HTTP, services coordinate business operations, repositories handle SQL, integrations handle external providers. No repository dependency on an AI provider. Avoid HTTP exceptions in domain logic.
- Organise both frontend and backend by cohesive feature, with functional subpackages where justified. Keep shared code genuinely shared. Match Java package declarations to directories. Use descriptive class, file, method and variable names and British English for application-owned terminology (catalogue, initialise, colour). Do not rename external API identifiers merely to change spelling.
- Follow Clean Code, SOLID and data-oriented programming (DOP): immutable data, pure transformations, explicit dependencies, focused responsibilities, composition over inheritance, records and sealed types for appropriate closed alternatives. Prefer the simplest design that meets the requirements; avoid speculative interfaces, wrappers, factories and abstraction layers.

## Java
- Use modern stable Java supported by the selected Spring Boot, Maven, Lombok and other dependencies. Verify compatibility; do not silently downgrade or invent versions.
- Use `var` for local variables where the inferred type is clear. Keep fields, parameters and return types explicit. Use final fields, immutable records, defensive copies and value equality for array-backed values.
- Use Lombok selectively: `@RequiredArgsConstructor` for straightforward dependency injection, `@Slf4j` for actual logging, `@Builder` for construction with four or more parameters. Use named builder calls in production and tests. Exempt framework binding, canonical record constructors, and Spring dependency injection from mandatory builder invocation. Keep explicit constructors where lifecycle logic or validation requires them. Builders must invoke validation and preserve immutability. Avoid `@Data`, unnecessary setters and `@SneakyThrows`. Configure annotation processing explicitly and exclude Lombok from runtime packaging.
- Use Jakarta Bean Validation at REST boundaries, explicit domain validation, `ProblemDetail` for errors, safe logging, typed configuration properties and clear transaction boundaries. Never log credentials or expose secrets in error responses.
- Use parameterised `JdbcClient` queries and readable Java text blocks for PostgreSQL/pgvector. Use versioned Flyway migrations and one-time seed data. Test fresh and existing databases; never silently destroy user data.

## React and TypeScript
- Use strict TypeScript, `const` by default and `let` only for reassignment; never `var`. Prefer readonly data, discriminated unions, typed object parameters and pure functions. Avoid `any`, unsafe assertions and unnecessary non-null assertions. Validate untrusted JSON at boundaries.
- Keep entry points small, components focused, hooks responsible for state/effects, API transport centralised and feature logic independently testable. Handle errors, cancellation, loading and empty states. Avoid stale requests and unnecessary effects or renders.
- Audit all imports, exports, dependencies, assets, CSS selectors and scripts before removing unused code. Account for framework discovery, reflection, dynamic imports, CSS and HTML references, tests and build-time use. Do not remove useful tests or licence notices.

## Performance, SEO and accessibility
- Optimise images (WebP/AVIF when appropriate), load critical content promptly, lazy-load noncritical features, use sensible caching and compression, measure bundle size and Core Web Vitals. Avoid speculative memoisation and unnecessary dependencies.
- Use semantic HTML, accessible controls, keyboard navigation, focus management, descriptive metadata and responsive layouts. Keep local/private applications noindex; public SEO requires crawlable routes, genuine canonical URLs and appropriate sitemap. Do not expose local services to achieve SEO.
- Preserve visual design unless requested; check light/dark modes, responsive layouts and animation artefacts in a browser.

## Testing and delivery
- Review every affected file and its callers. Update tests with refactors, add regression coverage, retain meaningful assertions. Run frontend dependency installation, type checking, unit tests, production build and browser tests; run Maven clean verify with the correct JDK, PostgreSQL/pgvector integration tests and migration checks. Test the Windows launcher where applicable.
- Do not disable tests, relax compiler checks, fabricate results or claim a passing build without execution. Report commands, actual outcomes and blockers; distinguish static checks from runtime tests. Review the final diff for stale references, unused code, package consistency and accidental changes.
- For Windows local projects, provide a one-click root launcher, a single README, source-only ZIP without compiled JARs, node_modules or build directories, and a self-contained root `preview.html` generated from the current frontend where requested. Keep root clutter minimal. Retain required third-party licence notices. Verify archive integrity and contents; provide a separate preview link when requested.
