# Netizen Kanban Board

A minimal dark Kanban project manager for Linux, built with Electron and TypeScript.

<img width="665" alt="netizen-kanban" src="https://github.com/user-attachments/assets/14aae728-f281-4ac2-96bc-14939539028d" />


## Features

- Organizes work into columns.
- Creates and manages cards.
- Applies labels to cards.
- Packages for Linux as an AppImage only.

## Requirements

- **Arch Linux:** `base-devel`, `nodejs`, `npm`, `fuse2`.
- **Ubuntu:** `build-essential`, `nodejs`, `npm`, `libfuse2`.
- **Fedora:** `gcc-c++`, `make`, `nodejs`, `npm`, `fuse-libs`.

## Building

```bash
npm run build
```

## Running

```bash
chmod +x build/*.AppImage
./build/*.AppImage
```
