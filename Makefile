.PHONY: all build watch clean package install icon publish publish-vscode publish-ovsx publish-all help bump-patch bump-minor bump-major

# Default target
all: build

# Install dependencies
install:
	npm install

# Build the extension
build:
	npm run compile

# Watch mode for development
watch:
	npm run watch

# Clean build artifacts
clean:
	rm -rf out/
	rm -rf media/
	rm -rf node_modules/
	rm -f *.vsix

# Generate PNG icon from SVG (tries multiple tools)
icon: images/icon-source.png
	@mkdir -p images
	@if command -v magick >/dev/null 2>&1; then \
		magick images/icon-source.png -resize 512x512 -strip -define png:compression-level=9 images/icon.png; \
	elif command -v convert >/dev/null 2>&1; then \
		convert images/icon-source.png -resize 512x512 -strip -define png:compression-level=9 images/icon.png; \
	else \
		echo "Error: ImageMagick not found. Install with: brew install imagemagick"; \
		exit 1; \
	fi
	@echo "Icon generated: images/icon.png (512x512 from images/icon-source.png)"

# Package the extension as .vsix
package: build icon
	npm run package

# ============================================
# Version Bumping
# ============================================

# Bump patch version (0.0.x)
bump-patch:
	npm version patch --no-git-tag-version
	@echo "Version bumped to $$(node -p "require('./package.json').version")"

# Bump minor version (0.x.0)
bump-minor:
	npm version minor --no-git-tag-version
	@echo "Version bumped to $$(node -p "require('./package.json').version")"

# Bump major version (x.0.0)
bump-major:
	npm version major --no-git-tag-version
	@echo "Version bumped to $$(node -p "require('./package.json').version")"

# ============================================
# VS Code Marketplace
# ============================================

# Publishes the version committed to main, using the registry trust policy.
publish-vscode:
	gh workflow run publish.yml --ref main -f publish=true -f registry=vscode

# ============================================
# Open VSX Registry
# ============================================

publish-ovsx:
	gh workflow run publish.yml --ref main -f publish=true -f registry=openvsx

# ============================================
# Publish to Both Marketplaces
# ============================================

# Publish to both VS Code Marketplace and Open VSX
publish-all:
	gh workflow run publish.yml --ref main -f publish=true -f registry=both

# Alias for backwards compatibility
publish: publish-vscode

# ============================================
# Development
# ============================================

# Run extension in VS Code (opens new window)
run:
	code --extensionDevelopmentPath="$(PWD)"

# Lint TypeScript files
lint:
	@if command -v npx >/dev/null 2>&1; then \
		npx tsc --noEmit; \
	else \
		echo "npx not found"; \
	fi

# ============================================
# Help
# ============================================

help:
	@echo "Calliope Markdown Extension - Build Commands"
	@echo ""
	@echo "Development:"
	@echo "  make install       - Install npm dependencies"
	@echo "  make build         - Compile TypeScript"
	@echo "  make watch         - Watch mode for development"
	@echo "  make run           - Launch VS Code with extension"
	@echo "  make lint          - Type-check without emitting"
	@echo "  make clean         - Remove build artifacts"
	@echo ""
	@echo "Packaging:"
	@echo "  make icon          - Generate PNG icon from SVG"
	@echo "  make package       - Create .vsix package"
	@echo ""
	@echo "Version Bumping:"
	@echo "  make bump-patch    - Bump patch version (0.0.x)"
	@echo "  make bump-minor    - Bump minor version (0.x.0)"
	@echo "  make bump-major    - Bump major version (x.0.0)"
	@echo ""
	@echo "Publishing - VS Code Marketplace:"
	@echo "  make publish-vscode          - Dispatch trusted publishing from main"
	@echo ""
	@echo "Publishing - Open VSX:"
	@echo "  make publish-ovsx            - Dispatch Open VSX publishing from main"
	@echo ""
	@echo "Publishing - Both:"
	@echo "  make publish-all             - Publish to both marketplaces"
	@echo ""
	@echo "Publishing setup:"
	@echo "  Requires authenticated gh CLI and registry trust registrations."
	@echo "  Bump and merge the version first; publish commands use main."
	@echo "  Commands dispatch a workflow; watch its result in GitHub Actions."
	@echo "  See docs/publishing.md for setup, validation and recovery."
	@echo ""
	@echo "Icon Generation (requires one of):"
	@echo "  brew install librsvg         # rsvg-convert"
	@echo "  brew install inkscape        # inkscape"
	@echo "  brew install imagemagick     # convert"
