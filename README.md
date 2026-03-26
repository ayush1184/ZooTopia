# H-Town Zootopia

A modern, responsive website for H-Town Zootopia built with React and Vite. This project implements a complete UI/UX design system with a zoo-themed color palette, custom typography, and a full suite of interactive components.

## 🎯 Features

- **Responsive Design**: Fully responsive layout that works seamlessly across all devices
- **Modern UI Components**: 
  
  - Responsive design using React and Tailwind CSS
  - Animal browsing and detailed animal pages
  - Admin panel for adding data (animals, enclosures, workers, etc.)
  - User authentication (sign in / sign up)
  -  MySQL database integration
  - Automated triggers to maintain enclosure occupancy
- **Custom Design System**: Zoo-themed color palette and typography
- **Fast Development**: Built with Vite for lightning-fast hot module replacement

## 🛠️ Tech Stack

- **React 18** - Modern React with hooks
- **Vite** - Next-generation frontend build tool
- **Tailwind CSS** - Utility-first CSS framework with custom theme
- **Lucide React** - Beautiful icon library

## 📋 Prerequisites

- Node.Js
- MySQL
(Optional)
- [Bun](https://bun.sh) (v1.1.0 or higher)

## 🚀 Getting Started

### Installation

1. Clone the repository:
```bash
git clone https://github.com/ayush1184/ZooTopia.git
cd ZooTopia
```

2. Install dependencies:
```bash
bun install
```

### Development

Start the development server:
```bash
bun run dev
```

The application will be available at [http://localhost:5173](http://localhost:5173).

### Build for Production

Build the project:
```bash
bun run build
```

Preview the production build:
```bash
bun run preview
```

## 📁 Project Structure

```
ZooTopia/
├── src/
│   ├── components/          # React components
│   │   ├── AnnouncementBar.jsx
│   │   ├── Header.jsx
│   │   ├── HeroBanner.jsx
│   │   ├── ZooHoursBar.jsx
│   │   ├── Experiences.jsx
│   │   ├── LiveCameras.jsx
│   │   ├── Explorer.jsx
│   │   ├── GettingHere.jsx
│   │   ├── PromoGrid.jsx
│   │   └── Footer.jsx
│   ├── App.jsx              # Main application component
│   ├── ErrorBoundary.jsx    # Error boundary component
│   ├── main.jsx             # Application entry point
│   └── index.css            # Global styles and Tailwind imports
├── public/                  # Static assets
│   └── assets/             # Images and media files
├── package.json            # Project dependencies and scripts
├── tailwind.config.js      # Tailwind CSS configuration
├── vite.config.js          # Vite configuration
└── ui_ux.md                # Design system reference
```

## 🎨 Design System

### Typography
- **Headings**: Oswald (Google Fonts)
- **Body**: Open Sans (Google Fonts)

### Colors
The design system uses HSL CSS variables for a consistent color palette:
- Background colors
- Primary green
- Secondary gold
- Zoo brown
- Zoo dark
- And more...

### Layout
- Maximum container width: `max-w-7xl`
- Responsive grid layouts
- Sticky header navigation

## 📚 Documentation

- **Design Reference**: See `ui_ux.md` for the complete UI/UX design system

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📝 License

This project is private and proprietary.

## 🔗 Links

- Repository: [https://github.com/ayush1184/ZooTopia](https://github.com/ayush1184/ZooTopia)

---

Built with ❤️ for H-Town Zootopia
