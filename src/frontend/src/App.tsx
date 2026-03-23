import { motion } from "motion/react";

export default function App() {
  const year = new Date().getFullYear();
  const hostname = window.location.hostname;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Ambient glow */}
      <div
        aria-hidden="true"
        className="fixed top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full pointer-events-none"
        style={{
          background:
            "radial-gradient(circle, oklch(0.82 0.08 75 / 0.07) 0%, transparent 70%)",
        }}
      />

      {/* Header */}
      <motion.header
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="px-8 py-6 flex items-center justify-between"
      >
        <span className="font-display text-sm tracking-widest text-muted-foreground uppercase">
          Hello World
        </span>
        <div className="h-px w-16 bg-border" />
      </motion.header>

      {/* Main content */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 py-16">
        <motion.div
          initial={{ opacity: 0, y: 32 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="text-center max-w-2xl"
        >
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 0.4 }}
            className="font-body text-xs tracking-[0.2em] text-muted-foreground uppercase mb-8"
          >
            A gentle greeting from the web
          </motion.p>

          <h1 className="font-display font-bold text-foreground leading-none mb-6">
            <motion.span
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.7,
                delay: 0.5,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="block text-7xl sm:text-8xl md:text-9xl"
            >
              Hello,
            </motion.span>
            <motion.span
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.7,
                delay: 0.7,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="block text-7xl sm:text-8xl md:text-9xl"
              style={{ color: "oklch(var(--primary))" }}
            >
              <em className="font-accent not-italic">World!</em>
            </motion.span>
          </h1>

          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.8, delay: 1.0, ease: [0.22, 1, 0.36, 1] }}
            className="flex items-center justify-center gap-4 mb-8 origin-center"
          >
            <div className="h-px w-24 bg-border" />
            <div
              className="w-1.5 h-1.5 rounded-full"
              style={{ background: "oklch(var(--accent))" }}
            />
            <div className="h-px w-24 bg-border" />
          </motion.div>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 1.1 }}
            className="font-body text-muted-foreground text-base sm:text-lg leading-relaxed max-w-md mx-auto"
          >
            A clean, minimal greeting — the timeless first step of every
            developer&apos;s journey.
          </motion.p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 1.4 }}
          className="flex flex-wrap items-center justify-center gap-3 mt-16"
        >
          {["React 19", "TypeScript", "Tailwind CSS"].map((tech) => (
            <span
              key={tech}
              className="font-body text-xs px-4 py-1.5 rounded-full border border-border text-muted-foreground tracking-wide"
            >
              {tech}
            </span>
          ))}
        </motion.div>
      </main>

      {/* Footer */}
      <motion.footer
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6, delay: 1.6 }}
        className="px-8 py-6 flex items-center justify-center"
      >
        <p className="font-body text-xs text-muted-foreground text-center">
          &copy; {year}.{" "}
          <a
            href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(hostname)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-foreground transition-colors"
          >
            Built with ♥ using caffeine.ai
          </a>
        </p>
      </motion.footer>
    </div>
  );
}
