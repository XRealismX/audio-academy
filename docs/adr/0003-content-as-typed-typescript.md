# Learning content authored as typed TypeScript Modules

**Module** content is authored as self-contained TypeScript objects conforming to a strict content schema, rendered by one generic Lesson engine. JSON/MDX files loaded at runtime were considered and rejected: typed TS gives compile-time validation of content, one bundler pipeline, and zero content-loader infrastructure. Consequence: content changes require a rebuild — acceptable because content ships inside the app.
