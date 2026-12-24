import { useState, useEffect, useRef } from "react";
import codecafeDesktopScreenshot from "./assets/codecafe-desktop.webp";
import wikiracingDesktopScreenshot from "./assets/wikiracing-desktop.webp";
import paintaroundClip from "./assets/paintaround-clip.mp4";
import paintaroundClipPoster from "./assets/paintaround-clip-poster.webp";
import gettysburgAdvisorImage from "./assets/gettysburg-advisor-planner.webp";
import { FaGithub, FaLinkedin, FaStar, FaYoutube } from "react-icons/fa";
import { FaXTwitter } from "react-icons/fa6";

function MobileSectionHeading({ label }: { label: string }) {
  const headingRef = useRef<HTMLDivElement>(null);
  const [isStuck, setIsStuck] = useState(false);

  useEffect(() => {
    let animationFrame = 0;

    const updateStickyState = () => {
      cancelAnimationFrame(animationFrame);
      animationFrame = requestAnimationFrame(() => {
        const heading = headingRef.current;
        const stuck =
          window.innerWidth < 1024 &&
          heading !== null &&
          heading.getBoundingClientRect().top <= 0;

        setIsStuck(stuck);
      });
    };

    updateStickyState();
    window.addEventListener("scroll", updateStickyState, { passive: true });
    window.addEventListener("resize", updateStickyState);

    return () => {
      cancelAnimationFrame(animationFrame);
      window.removeEventListener("scroll", updateStickyState);
      window.removeEventListener("resize", updateStickyState);
    };
  }, []);

  return (
    <div
      ref={headingRef}
      className={`sticky top-0 z-20 mb-4 py-4 transition-[backdrop-filter] duration-200 motion-reduce:transition-none lg:sr-only ${
        isStuck
          ? "-mx-6 w-[calc(100%+3rem)] bg-transparent px-6 backdrop-blur-xl"
          : "w-full bg-transparent px-0"
      }`}
    >
      <h2 className="text-sm font-bold uppercase tracking-widest text-gray-800 lg:sr-only">
        {label}
      </h2>
    </div>
  );
}

/* The clip opens and ends on the finished wall, which is also the poster, so
   the loop and the swap from poster to video don't show. It plays from the
   start each time it scrolls into view. */
function PaintaroundPreview() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [reduceMotion, setReduceMotion] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduceMotion(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio >= 0.3) {
          // Rejected when the browser blocks autoplay; the poster stays up.
          video.play().catch(() => {});
        } else if (!entry.isIntersecting) {
          video.pause();
          video.currentTime = 0;
        }
      },
      { threshold: [0, 0.3] },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, [reduceMotion]);

  const label =
    "Several people painting a wall and rocks by the Colosseum at once, around a mural of clownfish";
  const className =
    "aspect-[16/10] w-48 max-w-full rounded-[4px] object-cover shadow-[0_4px_12px_rgba(46,42,84,0.2)]";

  if (reduceMotion) {
    return (
      <img
        alt={label}
        width="640"
        height="400"
        decoding="async"
        src={paintaroundClipPoster}
        className={className}
      />
    );
  }

  return (
    <video
      ref={videoRef}
      aria-label={label}
      width="640"
      height="400"
      src={paintaroundClip}
      poster={paintaroundClipPoster}
      preload="auto"
      muted
      loop
      playsInline
      disablePictureInPicture
      className={`autoplay-clip ${className}`}
    />
  );
}

function App() {
  const [activeSection, setActiveSection] = useState<string>("about");
  const [isNearBottom, setIsNearBottom] = useState<boolean>(false);
  const [codeCafeStars, setCodeCafeStars] = useState<string | number>(536);
  const [areStarsFetched, setAreStarsFetched] = useState<boolean>(false);
  const [wikiRacingGames, setWikiRacingGames] = useState<string | number>(
    "785,000+",
  );
  const [areGamesFetched, setAreGamesFetched] = useState<boolean>(false);
  const [hasRevealTimedOut, setHasRevealTimedOut] = useState<boolean>(false);

  const handleOpenSourceClick = (e: React.MouseEvent) => {
    e.preventDefault();
    const section = document.getElementById("opensource");
    if (section) {
      const rect = section.getBoundingClientRect();
      const sectionMiddle = rect.top + rect.height / 2;
      const scrollTop = window.scrollY + sectionMiddle - window.innerHeight / 2;
      window.scrollTo({ top: scrollTop, behavior: "smooth" });
    }
  };

  useEffect(() => {
    const sections = [
      document.getElementById("about"),
      document.getElementById("projects"),
      document.getElementById("opensource"),
      document.getElementById("experience"),
    ].filter((el) => el !== null) as HTMLElement[];

    if (sections.length === 0) return;

    const observerOptions = {
      root: null,
      rootMargin: "-40% 0px -40% 0px", // Detect when section is in middle 20% of viewport
      threshold: 0.1,
    };

    const observerCallback = (entries: IntersectionObserverEntry[]) => {
      if (isNearBottom) return; // Don't override when near bottom

      // Prevent observer from overriding initial state immediately on page load
      if (window.scrollY === 0) return;

      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          setActiveSection(entry.target.id);
        }
      });
    };

    // Handle top and bottom edge cases, let intersection observer handle middle sections
    const handleScroll = () => {
      const scrollTop = window.scrollY;
      const documentHeight = document.documentElement.scrollHeight;
      const windowHeight = window.innerHeight;
      const scrollPercent = scrollTop / (documentHeight - windowHeight);

      const nearTop = scrollTop < 100;
      const nearBottom = scrollPercent > 0.95;
      setIsNearBottom(nearBottom || nearTop);

      if (nearTop) {
        setActiveSection("about");
      } else if (nearBottom) {
        setActiveSection("experience");
      }
    };

    const observer = new IntersectionObserver(
      observerCallback,
      observerOptions,
    );
    sections.forEach((section) => observer.observe(section));

    window.addEventListener("scroll", handleScroll);

    return () => {
      sections.forEach((section) => observer.unobserve(section));
      observer.disconnect();
      window.removeEventListener("scroll", handleScroll);
    };
  }, [isNearBottom]);

  useEffect(() => {
    fetch("https://api.github.com/repos/mrktsm/codecafe", {
      signal: AbortSignal.timeout(5000),
    })
      .then((response) => response.json())
      .then((data) => {
        if (data && typeof data.stargazers_count === "number") {
          setCodeCafeStars(data.stargazers_count);
        } else {
          console.warn(
            "Could not fetch CodeCafé stars or data format unexpected.",
          );
        }
      })
      .catch((error) => {
        console.error("Error fetching CodeCafé stars:", error);
      })
      .finally(() => {
        setAreStarsFetched(true);
      });
  }, []);

  useEffect(() => {
    // The count is public and cached server side, so no key and no Supabase
    // client here.
    fetch("https://api.wikiracing.org/api/stats", {
      signal: AbortSignal.timeout(5000),
    })
      .then((response) => response.json())
      .then((data) => {
        if (data && typeof data.gamesPlayed === "number") {
          setWikiRacingGames(data.gamesPlayed);
        } else {
          console.warn(
            "Could not fetch wikiracing.org games or data format unexpected.",
          );
        }
      })
      .catch((error) => {
        console.error("Error fetching wikiracing.org games:", error);
      })
      .finally(() => {
        setAreGamesFetched(true);
      });
  }, []);

  // The page waits briefly for the live counts so they don't visibly swap in
  // over the placeholders, but never longer than this on a slow connection;
  // late counts just update in place.
  useEffect(() => {
    const timer = setTimeout(() => setHasRevealTimedOut(true), 1200);
    return () => clearTimeout(timer);
  }, []);

  const isLoadingPage =
    !hasRevealTimedOut && !(areStarsFetched && areGamesFetched);

  const formattedWikiRacingGames =
    typeof wikiRacingGames === "number"
      ? wikiRacingGames.toLocaleString("en-US")
      : wikiRacingGames;

  return (
    <div
      className={`mx-auto min-h-screen max-w-screen-xl font-sans text-black lg:flex lg:justify-between lg:gap-4 relative z-10 selection:bg-slate-500/25 selection:text-slate-950 transition-opacity duration-500 ease-in-out ${
        isLoadingPage ? "opacity-0" : "opacity-100"
      }`}
    >
      <header className="lg:sticky lg:top-0 lg:flex lg:max-h-screen lg:w-[40%] lg:flex-col lg:justify-between px-6 py-12 lg:px-24 lg:py-24 z-30">
        <div>
          <h1 className="text-4xl font-medium text-gray-800 whitespace-nowrap">
            Marko Tsymbaliuk
          </h1>
          <h2 className="mt-3 text-xl font-medium text-gray-800">
            Software Engineer
          </h2>
          <p className="mt-4 max-w-[22rem] text-balance lg:-mr-32 text-base font-medium text-gray-800">
            I design and build real-time software people share, and make it feel
            good to use.
          </p>
          <nav
            className="nav hidden lg:block mt-16"
            aria-label="In-page jump links"
          >
            <ul className="w-max">
              <li>
                <a className="group flex items-center py-3" href="#about">
                  <span
                    className={`nav-indicator mr-4 h-px transition-all group-hover:w-16 group-hover:bg-slate-950 group-focus-visible:w-16 group-focus-visible:bg-slate-950 motion-reduce:transition-none ${
                      activeSection === "about"
                        ? "w-16 bg-slate-950"
                        : "w-8 bg-slate-500"
                    }`}
                  ></span>
                  <span
                    className={`nav-text text-xs font-bold uppercase tracking-widest group-hover:text-slate-950 group-focus-visible:text-slate-950 ${
                      activeSection === "about"
                        ? "text-slate-950"
                        : "text-slate-700"
                    }`}
                  >
                    About
                  </span>
                </a>
              </li>
              <li>
                <a className="group flex items-center py-3" href="#projects">
                  <span
                    className={`nav-indicator mr-4 h-px transition-all group-hover:w-16 group-hover:bg-slate-950 group-focus-visible:w-16 group-focus-visible:bg-slate-950 motion-reduce:transition-none ${
                      activeSection === "projects"
                        ? "w-16 bg-slate-950"
                        : "w-8 bg-slate-500"
                    }`}
                  ></span>
                  <span
                    className={`nav-text text-xs font-bold uppercase tracking-widest group-hover:text-slate-950 group-focus-visible:text-slate-950 ${
                      activeSection === "projects"
                        ? "text-slate-950"
                        : "text-slate-700"
                    }`}
                  >
                    Selected Work
                  </span>
                </a>
              </li>
              <li>
                <a
                  className="group flex items-center py-3"
                  href="#opensource"
                  onClick={handleOpenSourceClick}
                >
                  <span
                    className={`nav-indicator mr-4 h-px transition-all group-hover:w-16 group-hover:bg-slate-950 group-focus-visible:w-16 group-focus-visible:bg-slate-950 motion-reduce:transition-none ${
                      activeSection === "opensource"
                        ? "w-16 bg-slate-950"
                        : "w-8 bg-slate-500"
                    }`}
                  ></span>
                  <span
                    className={`nav-text text-xs font-bold uppercase tracking-widest group-hover:text-slate-950 group-focus-visible:text-slate-950 ${
                      activeSection === "opensource"
                        ? "text-slate-950"
                        : "text-slate-700"
                    }`}
                  >
                    Open Source
                  </span>
                </a>
              </li>
              <li>
                <a className="group flex items-center py-3" href="#experience">
                  <span
                    className={`nav-indicator mr-4 h-px transition-all group-hover:w-16 group-hover:bg-slate-950 group-focus-visible:w-16 group-focus-visible:bg-slate-950 motion-reduce:transition-none ${
                      activeSection === "experience"
                        ? "w-16 bg-slate-950"
                        : "w-8 bg-slate-500"
                    }`}
                  ></span>
                  <span
                    className={`nav-text text-xs font-bold uppercase tracking-widest group-hover:text-slate-950 group-focus-visible:text-slate-950 ${
                      activeSection === "experience"
                        ? "text-slate-950"
                        : "text-slate-700"
                    }`}
                  >
                    Experience
                  </span>
                </a>
              </li>
            </ul>
          </nav>
        </div>
        <ul className="mt-8 flex items-center gap-4">
          <li>
            <a
              href="https://github.com/mrktsm"
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex rounded text-2xl text-gray-600 transition-colors hover:text-[#181717] focus-visible:text-[#181717] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-slate-700"
              aria-label="GitHub (opens in new tab)"
            >
              <FaGithub aria-hidden="true" />
            </a>
          </li>
          <li>
            <a
              href="https://linkedin.com/in/marko-tsymbaliuk"
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex rounded text-2xl text-gray-600 transition-colors hover:text-[#0A66C2] focus-visible:text-[#0A66C2] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-slate-700"
              aria-label="LinkedIn (opens in new tab)"
            >
              <FaLinkedin aria-hidden="true" />
            </a>
          </li>
          <li>
            <a
              href="https://www.youtube.com/@markotsymbaliuk"
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex rounded text-2xl text-gray-600 transition-colors hover:text-[#FF0000] focus-visible:text-[#FF0000] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-slate-700"
              aria-label="YouTube (opens in new tab)"
            >
              <FaYoutube aria-hidden="true" />
            </a>
          </li>
          <li>
            <a
              href="https://x.com/markotsymbaluk"
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex rounded text-2xl text-gray-600 transition-colors hover:text-black focus-visible:text-black focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-slate-700"
              aria-label="X (opens in new tab)"
            >
              <FaXTwitter aria-hidden="true" />
            </a>
          </li>
        </ul>
      </header>

      <main
        id="content"
        className="lg:w-[60%] px-6 pt-12 pb-16 lg:px-24 lg:py-24 z-30"
      >
        <section
          id="about"
          className="mb-16 scroll-mt-16 md:mb-20 lg:mb-24 lg:scroll-mt-24"
        >
          <MobileSectionHeading label="About" />
          <p className="text-base font-medium text-gray-800">
            I graduated from <a href="https://www.gettysburg.edu/" target="_blank" rel="noreferrer noopener" className="link-highlight font-semibold text-gray-900">Gettysburg College</a> in December 2026 with a degree in Computer Science.
          </p>
          <p className="mt-4 text-base font-medium text-gray-800">
            I’m best known for <a href="https://wikiracing.org" target="_blank" rel="noreferrer noopener" className="link-highlight font-semibold text-gray-900">wikiracing.org</a>, the multiplayer <a href="https://en.wikipedia.org/wiki/Wikiracing" target="_blank" rel="noreferrer noopener" className="link-highlight whitespace-nowrap font-semibold text-gray-900">Wikipedia racing</a> game where players compete to get from one article to another using only the links on each page. It’s passed one million races and 12,000 registered accounts. I build on feedback from our <a href="https://discord.gg/R4t6Et6H9M" target="_blank" rel="noreferrer noopener" className="link-highlight font-semibold text-gray-900">Discord</a> community, where players shave tenths of a second off their routes and have written their own <a href="https://wikiracing.org/updates/pebbles-wikiracing-guide" target="_blank" rel="noreferrer noopener" className="link-highlight font-semibold text-gray-900">strategy guide</a>.
          </p>
          <p className="mt-4 text-base font-medium text-gray-800">
            Right now I’m building <a href="https://paintaround.com" target="_blank" rel="noreferrer noopener" className="link-highlight font-semibold text-gray-900">paintaround.com</a>, where anyone can paint on real places around the world and find what others left behind. The hardest part was making the paint look like it’s really there: it wraps around the actual walls and objects, and the photo’s light and shadows fall across it.
          </p>
          <p className="mt-4 text-base font-medium text-gray-800">
            Before that, I built <a href="https://github.com/mrktsm/codecafe" target="_blank" rel="noreferrer noopener" className="link-highlight font-semibold text-gray-900">CodeCafé</a>, an open-source code editor with a custom <a href="https://youtu.be/NRYpmEbF7lk" target="_blank" rel="noreferrer noopener" className="link-highlight font-semibold text-gray-900">Operational Transformation</a> engine that lets people edit the same file at once. It reached the front page of <a href="https://news.ycombinator.com/item?id=43892856" target="_blank" rel="noreferrer noopener" className="link-highlight font-semibold text-gray-900">Hacker News</a> and has {codeCafeStars} GitHub stars.
          </p>
          <p className="mt-4 text-base font-medium text-gray-800">
            I’ve also written code that was merged into <a href="https://github.com/apache/cassandra/commit/b26e33d50698f080f801983e34c883a82082b26d" target="_blank" rel="noreferrer noopener" className="link-highlight font-semibold text-gray-900">Apache Cassandra</a>, and built <a href="https://www.youtube.com/playlist?list=PLs8Bzf5mYLHX8fncmAPdhv0spaHDgvnGW" target="_blank" rel="noreferrer noopener" className="link-highlight font-semibold text-gray-900">software still in use at Gettysburg College</a>, from how professors run exams to how students plan their courses.
          </p>
        </section>
        <section
          id="projects"
          className="mb-16 scroll-mt-16 md:mb-20 lg:mb-24 lg:scroll-mt-24"
        >
          <MobileSectionHeading label="Selected Work" />
          <div className="mt-4 project-list">
            <div className="project-card mb-12 group relative block pb-1 transition-all">
              <div className="absolute -inset-x-4 -inset-y-4 z-0 hidden rounded-md transition motion-reduce:transition-none lg:-inset-x-6 lg:block lg:group-hover:bg-orange-50/30 lg:group-hover:shadow-[0_16px_44px_rgba(46,42,84,0.12)]"></div>

              <div className="isolate sm:grid sm:grid-cols-8 sm:gap-8 md:gap-4">
                <div className="mb-4 flex min-h-[7.5rem] items-center justify-start sm:mb-0 sm:order-2 sm:col-span-3 sm:justify-center">
                  <img
                    alt="wikiracing.org homepage with the daily leaderboard, friends, and recent races"
                    width="1280"
                    height="800"
                    decoding="async"
                    src={wikiracingDesktopScreenshot}
                    className="aspect-[16/10] w-48 max-w-full rounded-[4px] ring-1 ring-slate-900/10 object-cover shadow-[0_4px_12px_rgba(46,42,84,0.2)]"
                  />
                </div>
                <div className="sm:col-span-5">
                  <h3 className="text-lg font-medium text-gray-800 group-hover:text-slate-950">
                    <a
                      href="https://wikiracing.org"
                      target="_blank"
                      rel="noreferrer noopener"
                      aria-label="wikiracing.org (opens in new tab)"
                      className="static before:absolute before:inset-0"
                    >
                      wikiracing.org
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                        className="inline-block h-4 w-4 shrink-0 transition-transform group-hover:-translate-y-1 group-hover:translate-x-1 motion-reduce:transition-none ml-1"
                        aria-hidden="true"
                      >
                        <path
                          fillRule="evenodd"
                          d="M5.22 14.78a.75.75 0 001.06 0l7.22-7.22v5.69a.75.75 0 001.5 0v-7.5a.75.75 0 00-.75-.75h-7.5a.75.75 0 000 1.5h5.69l-7.22 7.22a.75.75 0 000 1.06z"
                          clipRule="evenodd"
                        ></path>
                      </svg>
                    </a>
                  </h3>
                  <p className="mt-2 text-sm font-medium text-gray-800 select-none">
                    Multiplayer platform for racing across Wikipedia using only
                    article links, with matchmaking, ghost replays, and global
                    leaderboards.
                  </p>
                  <div className="flex items-center">
                    <div className="mt-2 flex items-center text-sm font-medium text-gray-600">
                      <span className="select-none">
                        {formattedWikiRacingGames}{" "}
                        Races Played
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <ul
                className="pointer-events-none relative mt-4 flex flex-wrap"
                aria-label="Technologies used"
              >
                <li className="mr-1 mt-2">
                  <div className="flex items-center rounded-full bg-slate-700/10 px-3 py-1 text-xs font-medium leading-5 text-slate-700 select-none">
                    React
                  </div>
                </li>
                <li className="mr-1 mt-2">
                  <div className="flex items-center rounded-full bg-slate-700/10 px-3 py-1 text-xs font-medium leading-5 text-slate-700 select-none">
                    TypeScript
                  </div>
                </li>
                <li className="mr-1 mt-2">
                  <div className="flex items-center rounded-full bg-slate-700/10 px-3 py-1 text-xs font-medium leading-5 text-slate-700 select-none">
                    Go
                  </div>
                </li>
                <li className="mr-1 mt-2">
                  <div className="flex items-center rounded-full bg-slate-700/10 px-3 py-1 text-xs font-medium leading-5 text-slate-700 select-none">
                    WebSockets
                  </div>
                </li>
                <li className="mr-1 mt-2">
                  <div className="flex items-center rounded-full bg-slate-700/10 px-3 py-1 text-xs font-medium leading-5 text-slate-700 select-none">
                    PostgreSQL
                  </div>
                </li>
                <li className="mr-1 mt-2">
                  <div className="flex items-center rounded-full bg-slate-700/10 px-3 py-1 text-xs font-medium leading-5 text-slate-700 select-none">
                    PWA
                  </div>
                </li>
                <li className="mr-1 mt-2">
                  <div className="flex items-center rounded-full bg-slate-700/10 px-3 py-1 text-xs font-medium leading-5 text-slate-700 select-none">
                    Matchmaking
                  </div>
                </li>
              </ul>
            </div>
            <div className="-mt-6 mb-12">
              <a
                href="https://www.youtube.com/watch?v=OoThXai9ujM"
                target="_blank"
                rel="noreferrer noopener"
                aria-label="Watch the wikiracing.org demo (opens in new tab)"
                className="link-highlight inline-flex items-center font-medium leading-tight text-gray-800 group"
              >
                Demo
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  className="ml-1 inline-block h-4 w-4 shrink-0 transition-transform group-hover:-translate-y-1 group-hover:translate-x-1 motion-reduce:transition-none"
                  aria-hidden="true"
                >
                  <path
                    fillRule="evenodd"
                    d="M5.22 14.78a.75.75 0 001.06 0l7.22-7.22v5.69a.75.75 0 001.5 0v-7.5a.75.75 0 00-.75-.75h-7.5a.75.75 0 000 1.5h5.69l-7.22 7.22a.75.75 0 000 1.06z"
                    clipRule="evenodd"
                  ></path>
                </svg>
              </a>
            </div>
            <div className="project-card mb-12 group relative block pb-1 transition-all">
              <div className="absolute -inset-x-4 -inset-y-4 z-0 hidden rounded-md transition motion-reduce:transition-none lg:-inset-x-6 lg:block lg:group-hover:bg-orange-50/30 lg:group-hover:shadow-[0_16px_44px_rgba(46,42,84,0.12)]"></div>

              <div className="isolate sm:grid sm:grid-cols-8 sm:gap-8 md:gap-4">
                <div className="mb-4 flex min-h-[7.5rem] items-center justify-start sm:mb-0 sm:order-2 sm:col-span-3 sm:justify-center">
                  <PaintaroundPreview />
                </div>
                <div className="sm:col-span-5">
                  <h3 className="text-lg font-medium text-gray-800 group-hover:text-slate-950">
                    <a
                      href="https://paintaround.com"
                      target="_blank"
                      rel="noreferrer noopener"
                      aria-label="paintaround.com (opens in new tab)"
                      className="static before:absolute before:inset-0"
                    >
                      paintaround.com
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                        className="inline-block h-4 w-4 shrink-0 transition-transform group-hover:-translate-y-1 group-hover:translate-x-1 motion-reduce:transition-none ml-1"
                        aria-hidden="true"
                      >
                        <path
                          fillRule="evenodd"
                          d="M5.22 14.78a.75.75 0 001.06 0l7.22-7.22v5.69a.75.75 0 001.5 0v-7.5a.75.75 0 00-.75-.75h-7.5a.75.75 0 000 1.5h5.69l-7.22 7.22a.75.75 0 000 1.06z"
                          clipRule="evenodd"
                        ></path>
                      </svg>
                    </a>
                  </h3>
                  <p className="mt-2 text-sm font-medium text-gray-800 select-none">
                    Draw on 360° photos of real places around the world and
                    discover what others left behind. Strokes follow the
                    surfaces and lighting in each photo, using per-place depth
                    and lighting maps.
                  </p>
                </div>
              </div>

              <ul
                className="pointer-events-none relative mt-4 flex flex-wrap"
                aria-label="Technologies used"
              >
                <li className="mr-1 mt-2">
                  <div className="flex items-center rounded-full bg-slate-700/10 px-3 py-1 text-xs font-medium leading-5 text-slate-700 select-none">
                    React
                  </div>
                </li>
                <li className="mr-1 mt-2">
                  <div className="flex items-center rounded-full bg-slate-700/10 px-3 py-1 text-xs font-medium leading-5 text-slate-700 select-none">
                    TypeScript
                  </div>
                </li>
                <li className="mr-1 mt-2">
                  <div className="flex items-center rounded-full bg-slate-700/10 px-3 py-1 text-xs font-medium leading-5 text-slate-700 select-none">
                    WebGL
                  </div>
                </li>
                <li className="mr-1 mt-2">
                  <div className="flex items-center rounded-full bg-slate-700/10 px-3 py-1 text-xs font-medium leading-5 text-slate-700 select-none">
                    WebSockets
                  </div>
                </li>
                <li className="mr-1 mt-2">
                  <div className="flex items-center rounded-full bg-slate-700/10 px-3 py-1 text-xs font-medium leading-5 text-slate-700 select-none">
                    Node.js
                  </div>
                </li>
                <li className="mr-1 mt-2">
                  <div className="flex items-center rounded-full bg-slate-700/10 px-3 py-1 text-xs font-medium leading-5 text-slate-700 select-none">
                    Depth Maps
                  </div>
                </li>
                <li className="mr-1 mt-2">
                  <div className="flex items-center rounded-full bg-slate-700/10 px-3 py-1 text-xs font-medium leading-5 text-slate-700 select-none">
                    PWA
                  </div>
                </li>
              </ul>
            </div>
            <div className="-mt-6 mb-12 flex flex-wrap items-center gap-x-6 gap-y-3">
              {[
                { label: "Demo", href: "https://youtu.be/LpU-LNkLy68" },
                { label: "GitHub", href: "https://github.com/mrktsm/paintaround.com" },
              ].map(({ label, href }) => (
                <a
                  key={href}
                  href={href}
                  target="_blank"
                  rel="noreferrer noopener"
                  aria-label={`paintaround.com: ${label} (opens in new tab)`}
                  className="link-highlight inline-flex items-center font-medium leading-tight text-gray-800 group"
                >
                  {label}
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    className="ml-1 inline-block h-4 w-4 shrink-0 transition-transform group-hover:-translate-y-1 group-hover:translate-x-1 motion-reduce:transition-none"
                    aria-hidden="true"
                  >
                    <path
                      fillRule="evenodd"
                      d="M5.22 14.78a.75.75 0 001.06 0l7.22-7.22v5.69a.75.75 0 001.5 0v-7.5a.75.75 0 00-.75-.75h-7.5a.75.75 0 000 1.5h5.69l-7.22 7.22a.75.75 0 000 1.06z"
                      clipRule="evenodd"
                    ></path>
                  </svg>
                </a>
              ))}
            </div>
            <div className="project-card mb-12 group relative block pb-1 transition-all">
              <div className="absolute -inset-x-4 -inset-y-4 z-0 hidden rounded-md transition motion-reduce:transition-none lg:-inset-x-6 lg:block lg:group-hover:bg-orange-50/30 lg:group-hover:shadow-[0_16px_44px_rgba(46,42,84,0.12)]"></div>

              <div className="isolate sm:grid sm:grid-cols-8 sm:gap-8 md:gap-4">
                <div className="mb-4 flex min-h-[7.5rem] items-center justify-start sm:mb-0 sm:order-2 sm:col-span-3 sm:justify-center">
                  <img
                    alt="CodeCafé editor open in two windows, with two people working in the same file next to a live preview of playing cards"
                    width="1280"
                    height="800"
                    decoding="async"
                    src={codecafeDesktopScreenshot}
                    className="aspect-[16/10] w-48 max-w-full object-contain drop-shadow-[0_4px_8px_rgba(46,42,84,0.2)]"
                  />
                </div>
                <div className="sm:col-span-5">
                  <h3 className="text-lg font-medium text-gray-800 group-hover:text-slate-950">
                    <a
                      href="https://github.com/mrktsm/codecafe"
                      target="_blank"
                      rel="noreferrer noopener"
                      aria-label="CodeCafé (opens in new tab)"
                      className="static before:absolute before:inset-0"
                    >
                      CodeCafé
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                        className="inline-block h-4 w-4 shrink-0 transition-transform group-hover:-translate-y-1 group-hover:translate-x-1 motion-reduce:transition-none ml-1"
                        aria-hidden="true"
                      >
                        <path
                          fillRule="evenodd"
                          d="M5.22 14.78a.75.75 0 001.06 0l7.22-7.22v5.69a.75.75 0 001.5 0v-7.5a.75.75 0 00-.75-.75h-7.5a.75.75 0 000 1.5h5.69l-7.22 7.22a.75.75 0 000 1.06z"
                          clipRule="evenodd"
                        ></path>
                      </svg>
                    </a>
                  </h3>
                  <p className="mt-2 text-sm font-medium text-gray-800 select-none">
                    Collaborative cloud IDE powered by a custom Operational
                    Transformation engine I built from scratch for Google
                    Docs-style simultaneous code editing.
                  </p>
                  <div className="flex items-center">
                    <div className="mt-2 flex items-center text-sm font-medium text-gray-600">
                      <FaStar className="mr-1 h-4 w-4" aria-hidden="true" />
                      <span className="select-none">
                        {codeCafeStars}{" "}
                        {typeof codeCafeStars === "number" ? "Stars" : ""}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <ul
                className="pointer-events-none relative mt-4 flex flex-wrap"
                aria-label="Technologies used"
              >
                <li className="mr-1 mt-2">
                  <div className="flex items-center rounded-full bg-slate-700/10 px-3 py-1 text-xs font-medium leading-5 text-slate-700 select-none">
                    React
                  </div>
                </li>
                <li className="mr-1 mt-2">
                  <div className="flex items-center rounded-full bg-slate-700/10 px-3 py-1 text-xs font-medium leading-5 text-slate-700 select-none">
                    TypeScript
                  </div>
                </li>
                <li className="mr-1 mt-2">
                  <div className="flex items-center rounded-full bg-slate-700/10 px-3 py-1 text-xs font-medium leading-5 text-slate-700 select-none">
                    Java
                  </div>
                </li>
                <li className="mr-1 mt-2">
                  <div className="flex items-center rounded-full bg-slate-700/10 px-3 py-1 text-xs font-medium leading-5 text-slate-700 select-none">
                    Spring Boot
                  </div>
                </li>
                <li className="mr-1 mt-2">
                  <div className="flex items-center rounded-full bg-slate-700/10 px-3 py-1 text-xs font-medium leading-5 text-slate-700 select-none">
                    WebSockets
                  </div>
                </li>
                <li className="mr-1 mt-2">
                  <div className="flex items-center rounded-full bg-slate-700/10 px-3 py-1 text-xs font-medium leading-5 text-slate-700 select-none">
                    Redis
                  </div>
                </li>
                <li className="mr-1 mt-2">
                  <div className="flex items-center rounded-full bg-slate-700/10 px-3 py-1 text-xs font-medium leading-5 text-slate-700 select-none">
                    AWS
                  </div>
                </li>
                <li className="mr-1 mt-2">
                  <div className="flex items-center rounded-full bg-slate-700/10 px-3 py-1 text-xs font-medium leading-5 text-slate-700 select-none">
                    OT
                  </div>
                </li>
              </ul>
            </div>
            <div className="-mt-6 mb-12 flex flex-wrap items-center gap-x-6 gap-y-3">
              {[
                { label: "Watch my walkthrough", href: "https://youtu.be/NRYpmEbF7lk" },
                { label: "Live site", href: "https://codecafe.app/" },
                { label: "GitHub", href: "https://github.com/mrktsm/codecafe" },
              ].map(({ label, href }) => (
                <a
                  key={href}
                  href={href}
                  target="_blank"
                  rel="noreferrer noopener"
                  aria-label={`CodeCafé: ${label} (opens in new tab)`}
                  className="link-highlight inline-flex items-center font-medium leading-tight text-gray-800 group"
                >
                  {label}
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    className="ml-1 inline-block h-4 w-4 shrink-0 transition-transform group-hover:-translate-y-1 group-hover:translate-x-1 motion-reduce:transition-none"
                    aria-hidden="true"
                  >
                    <path
                      fillRule="evenodd"
                      d="M5.22 14.78a.75.75 0 001.06 0l7.22-7.22v5.69a.75.75 0 001.5 0v-7.5a.75.75 0 00-.75-.75h-7.5a.75.75 0 000 1.5h5.69l-7.22 7.22a.75.75 0 000 1.06z"
                      clipRule="evenodd"
                    ></path>
                  </svg>
                </a>
              ))}
            </div>
            <div className="project-card mb-12 group relative block pb-1 transition-all">
              <div className="absolute -inset-x-4 -inset-y-4 z-0 hidden rounded-md transition motion-reduce:transition-none lg:-inset-x-6 lg:block lg:group-hover:bg-orange-50/30 lg:group-hover:shadow-[0_16px_44px_rgba(46,42,84,0.12)]"></div>

              <div className="isolate">
                <div>
                  <h3 className="text-lg font-medium text-gray-800 group-hover:text-slate-950">
                    <a
                      href="https://github.com/mrktsm/redis-in-go"
                      target="_blank"
                      rel="noreferrer noopener"
                      aria-label="Gedis (opens in new tab)"
                      className="static before:absolute before:inset-0"
                    >
                      Gedis
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                        className="inline-block h-4 w-4 shrink-0 transition-transform group-hover:-translate-y-1 group-hover:translate-x-1 motion-reduce:transition-none ml-1"
                        aria-hidden="true"
                      >
                        <path
                          fillRule="evenodd"
                          d="M5.22 14.78a.75.75 0 001.06 0l7.22-7.22v5.69a.75.75 0 001.5 0v-7.5a.75.75 0 00-.75-.75h-7.5a.75.75 0 000 1.5h5.69l-7.22 7.22a.75.75 0 000 1.06z"
                          clipRule="evenodd"
                        ></path>
                      </svg>
                    </a>
                  </h3>
                  <p className="mt-2 text-sm font-medium text-gray-800 select-none">
                    Redis-compatible database built from scratch in Go, with
                    pipelined commands, append-only persistence, and
                    primary-replica replication.
                  </p>
                </div>
              </div>

              <ul
                className="pointer-events-none relative mt-4 flex flex-wrap"
                aria-label="Technologies used"
              >
                <li className="mr-1 mt-2">
                  <div className="flex items-center rounded-full bg-slate-700/10 px-3 py-1 text-xs font-medium leading-5 text-slate-700 select-none">
                    Go
                  </div>
                </li>
                <li className="mr-1 mt-2">
                  <div className="flex items-center rounded-full bg-slate-700/10 px-3 py-1 text-xs font-medium leading-5 text-slate-700 select-none">
                    TCP Sockets
                  </div>
                </li>
                <li className="mr-1 mt-2">
                  <div className="flex items-center rounded-full bg-slate-700/10 px-3 py-1 text-xs font-medium leading-5 text-slate-700 select-none">
                    Concurrency
                  </div>
                </li>
                <li className="mr-1 mt-2">
                  <div className="flex items-center rounded-full bg-slate-700/10 px-3 py-1 text-xs font-medium leading-5 text-slate-700 select-none">
                    Skip Lists
                  </div>
                </li>
                <li className="mr-1 mt-2">
                  <div className="flex items-center rounded-full bg-slate-700/10 px-3 py-1 text-xs font-medium leading-5 text-slate-700 select-none">
                    Replication
                  </div>
                </li>
                <li className="mr-1 mt-2">
                  <div className="flex items-center rounded-full bg-slate-700/10 px-3 py-1 text-xs font-medium leading-5 text-slate-700 select-none">
                    Persistence
                  </div>
                </li>
              </ul>
            </div>
          </div>
          <div className="mt-12">
            <a
              className="link-highlight inline-flex items-center font-medium leading-tight text-gray-800 group"
              href="https://github.com/mrktsm"
              target="_blank"
              rel="noreferrer noopener"
              aria-label="View More Work on GitHub (opens in a new tab)"
            >
              View More Work on GitHub
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 20 20"
                fill="currentColor"
                className="ml-1 inline-block h-4 w-4 shrink-0 transition-transform group-hover:-translate-y-1 group-hover:translate-x-1 motion-reduce:transition-none"
                aria-hidden="true"
              >
                <path
                  fillRule="evenodd"
                  d="M5.22 14.78a.75.75 0 001.06 0l7.22-7.22v5.69a.75.75 0 001.5 0v-7.5a.75.75 0 00-.75-.75h-7.5a.75.75 0 000 1.5h5.69l-7.22 7.22a.75.75 0 000 1.06z"
                  clipRule="evenodd"
                ></path>
              </svg>
            </a>
          </div>
        </section>
        <section
          id="opensource"
          className="mb-16 scroll-mt-16 md:mb-20 lg:mb-24 lg:scroll-mt-24"
        >
          <MobileSectionHeading label="Open Source" />
          <div className="mt-4 group/list">
            <div className="mb-12 group relative block pb-1 transition-all lg:hover:!opacity-100 lg:group-hover/list:opacity-50">
              <div className="absolute -inset-x-4 -inset-y-4 z-0 hidden rounded-md transition motion-reduce:transition-none lg:-inset-x-6 lg:block lg:group-hover:bg-orange-50/30 lg:group-hover:shadow-[0_16px_44px_rgba(46,42,84,0.12)]"></div>

              <div className="isolate">
                <div>
                  <h3 className="text-lg font-medium text-gray-800 group-hover:text-slate-950">
                    <a
                      href="https://github.com/apache/cassandra/commit/b26e33d50698f080f801983e34c883a82082b26d"
                      target="_blank"
                      rel="noreferrer noopener"
                      aria-label="Apache Cassandra Open Source Contributions (opens in new tab)"
                      className="static before:absolute before:inset-0"
                    >
                      Apache Cassandra
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                        className="inline-block h-4 w-4 shrink-0 transition-transform group-hover:-translate-y-1 group-hover:translate-x-1 motion-reduce:transition-none ml-1"
                        aria-hidden="true"
                      >
                        <path
                          fillRule="evenodd"
                          d="M5.22 14.78a.75.75 0 001.06 0l7.22-7.22v5.69a.75.75 0 001.5 0v-7.5a.75.75 0 00-.75-.75h-7.5a.75.75 0 000 1.5h5.69l-7.22 7.22a.75.75 0 000 1.06z"
                          clipRule="evenodd"
                        ></path>
                      </svg>
                    </a>
                  </h3>
                  <p className="mt-1 text-sm font-medium text-gray-600">
                    Open Source Contributor · Aug 2025 - Present
                  </p>

                  <p className="mt-2 text-sm font-medium text-gray-800 select-none">
                    Made complex settings in Cassandra’s settings table readable
                    as JSON, so outside tools can parse them. Shipped in
                    Cassandra 5.0.6 and the 6.0 alpha after review by two Apache
                    committers.
                  </p>
                </div>
              </div>

              <ul
                className="pointer-events-none relative mt-4 flex flex-wrap"
                aria-label="Technologies used"
              >
                <li className="mr-1 mt-2">
                  <div className="flex items-center rounded-full bg-slate-700/10 px-3 py-1 text-xs font-medium leading-5 text-slate-700 select-none">
                    Java
                  </div>
                </li>
                <li className="mr-1 mt-2">
                  <div className="flex items-center rounded-full bg-slate-700/10 px-3 py-1 text-xs font-medium leading-5 text-slate-700 select-none">
                    Apache Cassandra
                  </div>
                </li>
                <li className="mr-1 mt-2">
                  <div className="flex items-center rounded-full bg-slate-700/10 px-3 py-1 text-xs font-medium leading-5 text-slate-700 select-none">
                    Database Systems
                  </div>
                </li>
                <li className="mr-1 mt-2">
                  <div className="flex items-center rounded-full bg-slate-700/10 px-3 py-1 text-xs font-medium leading-5 text-slate-700 select-none">
                    Open Source
                  </div>
                </li>
              </ul>
            </div>
          </div>
        </section>
        <section
          id="experience"
          className="mb-16 scroll-mt-16 md:mb-24 lg:mb-36 lg:scroll-mt-24"
        >
          <MobileSectionHeading label="Experience" />
          <div className="mt-4 group/list">
            <div className="mb-12 group relative block pb-1 transition-all lg:hover:!opacity-100 lg:group-hover/list:opacity-50">
              <div className="absolute -inset-x-4 -inset-y-4 z-0 hidden rounded-md transition motion-reduce:transition-none lg:-inset-x-6 lg:block lg:group-hover:bg-orange-50/30 lg:group-hover:shadow-[0_16px_44px_rgba(46,42,84,0.12)]"></div>

              <div className="isolate sm:grid sm:grid-cols-8 sm:gap-8 md:gap-4">
                <div className="mb-4 flex min-h-[7.5rem] items-center justify-start sm:mb-0 sm:order-2 sm:col-span-3 sm:justify-center lg:group-hover/list:opacity-100">
                  <div
                    className="w-48 max-w-full rounded-[4px]"
                    style={{ aspectRatio: "960/600" }}
                  >
                    <img
                      alt="Gettysburg College course advisor planning a student's week of classes"
                      width="960"
                      height="600"
                      decoding="async"
                      src={gettysburgAdvisorImage}
                      className="h-full w-full rounded-[4px] object-cover ring-1 ring-slate-900/10 drop-shadow-[0_4px_8px_rgba(46,42,84,0.16)] transition"
                    />
                  </div>
                </div>
                <div className="sm:col-span-5">
                  <h3 className="text-lg font-medium text-gray-800 group-hover:text-slate-950">
                    <a
                      href="https://www.youtube.com/watch?v=4__qZpW5DL4&list=PLs8Bzf5mYLHX8fncmAPdhv0spaHDgvnGW"
                      target="_blank"
                      rel="noreferrer noopener"
                      aria-label="Gettysburg College project walkthroughs (opens in new tab)"
                      className="static before:absolute before:inset-0"
                    >
                      Gettysburg College
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                        className="inline-block h-4 w-4 shrink-0 transition-transform group-hover:-translate-y-1 group-hover:translate-x-1 motion-reduce:transition-none ml-1"
                        aria-hidden="true"
                      >
                        <path
                          fillRule="evenodd"
                          d="M5.22 14.78a.75.75 0 001.06 0l7.22-7.22v5.69a.75.75 0 001.5 0v-7.5a.75.75 0 00-.75-.75h-7.5a.75.75 0 000 1.5h5.69l-7.22 7.22a.75.75 0 000 1.06z"
                          clipRule="evenodd"
                        ></path>
                      </svg>
                    </a>
                  </h3>
                  <p className="mt-1 text-sm font-medium text-gray-600">
                    Internship & Senior Capstone · 2025 - 2026
                  </p>

                  <p className="mt-2 text-sm font-medium text-gray-800 select-none">
                    Built a coding tutor inside the editor used in intro CS, a
                    platform professors use to run coding exams, and, for our
                    senior capstone, an advisor that helps students plan their
                    semester.
                  </p>
                </div>
              </div>

              <ul
                className="pointer-events-none relative mt-4 flex flex-wrap"
                aria-label="Technologies used"
              >
                <li className="mr-1 mt-2">
                  <div className="flex items-center rounded-full bg-slate-700/10 px-3 py-1 text-xs font-medium leading-5 text-slate-700 select-none">
                    React
                  </div>
                </li>
                <li className="mr-1 mt-2">
                  <div className="flex items-center rounded-full bg-slate-700/10 px-3 py-1 text-xs font-medium leading-5 text-slate-700 select-none">
                    TypeScript
                  </div>
                </li>
                <li className="mr-1 mt-2">
                  <div className="flex items-center rounded-full bg-slate-700/10 px-3 py-1 text-xs font-medium leading-5 text-slate-700 select-none">
                    Java
                  </div>
                </li>
                <li className="mr-1 mt-2">
                  <div className="flex items-center rounded-full bg-slate-700/10 px-3 py-1 text-xs font-medium leading-5 text-slate-700 select-none">
                    Python
                  </div>
                </li>
                <li className="mr-1 mt-2">
                  <div className="flex items-center rounded-full bg-slate-700/10 px-3 py-1 text-xs font-medium leading-5 text-slate-700 select-none">
                    FastAPI
                  </div>
                </li>
                <li className="mr-1 mt-2">
                  <div className="flex items-center rounded-full bg-slate-700/10 px-3 py-1 text-xs font-medium leading-5 text-slate-700 select-none">
                    Model Context Protocol
                  </div>
                </li>
              </ul>
            </div>
            <div className="-mt-6 mb-12">
              <a
                href="https://www.youtube.com/playlist?list=PLs8Bzf5mYLHX8fncmAPdhv0spaHDgvnGW"
                target="_blank"
                rel="noreferrer noopener"
                aria-label="Watch my Gettysburg College project walkthroughs (opens in new tab)"
                className="link-highlight inline-flex items-center font-medium leading-tight text-gray-800 group"
              >
                Watch my walkthroughs
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  className="ml-1 inline-block h-4 w-4 shrink-0 transition-transform group-hover:-translate-y-1 group-hover:translate-x-1 motion-reduce:transition-none"
                  aria-hidden="true"
                >
                  <path
                    fillRule="evenodd"
                    d="M5.22 14.78a.75.75 0 001.06 0l7.22-7.22v5.69a.75.75 0 001.5 0v-7.5a.75.75 0 00-.75-.75h-7.5a.75.75 0 000 1.5h5.69l-7.22 7.22a.75.75 0 000 1.06z"
                    clipRule="evenodd"
                  ></path>
                </svg>
              </a>
            </div>
            <div className="mb-12 group relative block pb-1 transition-all lg:hover:!opacity-100 lg:group-hover/list:opacity-50">
              <div className="absolute -inset-x-4 -inset-y-4 z-0 hidden rounded-md transition motion-reduce:transition-none lg:-inset-x-6 lg:block lg:group-hover:bg-orange-50/30 lg:group-hover:shadow-[0_16px_44px_rgba(46,42,84,0.12)]"></div>

              <div className="isolate">
                <div>
                  <h3 className="text-lg font-medium text-gray-800 group-hover:text-slate-950">
                    <a
                      href="https://www.youtube.com/watch?v=K9llFoodPjI"
                      target="_blank"
                      rel="noreferrer noopener"
                      aria-label="Poozle design walkthrough (opens in new tab)"
                      className="static before:absolute before:inset-0"
                    >
                      Software Engineer
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                        className="inline-block h-4 w-4 shrink-0 transition-transform group-hover:-translate-y-1 group-hover:translate-x-1 motion-reduce:transition-none ml-1"
                        aria-hidden="true"
                      >
                        <path
                          fillRule="evenodd"
                          d="M5.22 14.78a.75.75 0 001.06 0l7.22-7.22v5.69a.75.75 0 001.5 0v-7.5a.75.75 0 00-.75-.75h-7.5a.75.75 0 000 1.5h5.69l-7.22 7.22a.75.75 0 000 1.06z"
                          clipRule="evenodd"
                        ></path>
                      </svg>
                    </a>
                  </h3>
                  <p className="mt-1 text-sm font-medium text-gray-600">
                    Poozle · Remote · Oct 2025 - Mar 2026
                  </p>

                  <p className="mt-2 text-sm font-medium text-gray-800 select-none">
                    Built a Rocchio-based filter that learns from the jobs a user
                    rejects and hides similar listings. Also shipped streaks
                    across React Native and Node.js.
                  </p>
                </div>
              </div>

              <ul
                className="pointer-events-none relative mt-4 flex flex-wrap"
                aria-label="Technologies used"
              >
                <li className="mr-1 mt-2">
                  <div className="flex items-center rounded-full bg-slate-700/10 px-3 py-1 text-xs font-medium leading-5 text-slate-700 select-none">
                    React Native
                  </div>
                </li>
                <li className="mr-1 mt-2">
                  <div className="flex items-center rounded-full bg-slate-700/10 px-3 py-1 text-xs font-medium leading-5 text-slate-700 select-none">
                    Node.js
                  </div>
                </li>
                <li className="mr-1 mt-2">
                  <div className="flex items-center rounded-full bg-slate-700/10 px-3 py-1 text-xs font-medium leading-5 text-slate-700 select-none">
                    Vector Databases
                  </div>
                </li>
                <li className="mr-1 mt-2">
                  <div className="flex items-center rounded-full bg-slate-700/10 px-3 py-1 text-xs font-medium leading-5 text-slate-700 select-none">
                    Recommendations
                  </div>
                </li>
                <li className="mr-1 mt-2">
                  <div className="flex items-center rounded-full bg-slate-700/10 px-3 py-1 text-xs font-medium leading-5 text-slate-700 select-none">
                    Embeddings
                  </div>
                </li>
              </ul>
            </div>
            <div className="mb-12 group relative block pb-1 transition-all lg:hover:!opacity-100 lg:group-hover/list:opacity-50">
              <div className="absolute -inset-x-4 -inset-y-4 z-0 hidden rounded-md transition motion-reduce:transition-none lg:-inset-x-6 lg:block lg:group-hover:bg-orange-50/30 lg:group-hover:shadow-[0_16px_44px_rgba(46,42,84,0.12)]"></div>

              <div className="isolate">
                <div>
                  <h3 className="text-lg font-medium text-gray-800 group-hover:text-slate-950">
                    <a
                      href="https://www.gettysburg.edu"
                      target="_blank"
                      rel="noreferrer noopener"
                      aria-label="Computer Science Teaching Assistant (opens in new tab)"
                      className="static before:absolute before:inset-0"
                    >
                      Computer Science Teaching Assistant
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                        className="inline-block h-4 w-4 shrink-0 transition-transform group-hover:-translate-y-1 group-hover:translate-x-1 motion-reduce:transition-none ml-1"
                        aria-hidden="true"
                      >
                        <path
                          fillRule="evenodd"
                          d="M5.22 14.78a.75.75 0 001.06 0l7.22-7.22v5.69a.75.75 0 001.5 0v-7.5a.75.75 0 00-.75-.75h-7.5a.75.75 0 000 1.5h5.69l-7.22 7.22a.75.75 0 000 1.06z"
                          clipRule="evenodd"
                        ></path>
                      </svg>
                    </a>
                  </h3>
                  <p className="mt-1 text-sm font-medium text-gray-600">
                    Gettysburg College · Fall 2023 - Spring 2024
                  </p>

                  <p className="mt-2 text-sm font-medium text-gray-800 select-none">
                    Coached 60+ intro-CS students through Python labs and office
                    hours.
                  </p>
                </div>
              </div>

              <ul
                className="pointer-events-none relative mt-4 flex flex-wrap"
                aria-label="Technologies used"
              >
                <li className="mr-1 mt-2">
                  <div className="flex items-center rounded-full bg-slate-700/10 px-3 py-1 text-xs font-medium leading-5 text-slate-700 select-none">
                    Python
                  </div>
                </li>
                <li className="mr-1 mt-2">
                  <div className="flex items-center rounded-full bg-slate-700/10 px-3 py-1 text-xs font-medium leading-5 text-slate-700 select-none">
                    Teaching
                  </div>
                </li>
                <li className="mr-1 mt-2">
                  <div className="flex items-center rounded-full bg-slate-700/10 px-3 py-1 text-xs font-medium leading-5 text-slate-700 select-none">
                    OOP
                  </div>
                </li>
                <li className="mr-1 mt-2">
                  <div className="flex items-center rounded-full bg-slate-700/10 px-3 py-1 text-xs font-medium leading-5 text-slate-700 select-none">
                    Mentoring
                  </div>
                </li>
              </ul>
            </div>
          </div>
          <div className="mt-8">
            <a
              className="link-highlight inline-flex items-center font-medium leading-tight text-gray-800 group"
              href="/Marko_Tsymbaliuk_Resume.pdf"
              target="_blank"
              rel="noreferrer noopener"
              aria-label="View Resume (opens in new tab)"
            >
              <span>View My Resume</span>
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 20 20"
                fill="currentColor"
                className="ml-1 inline-block h-4 w-4 shrink-0 transition-transform group-hover:-translate-y-1 group-hover:translate-x-1 motion-reduce:transition-none"
                aria-hidden="true"
              >
                <path
                  fillRule="evenodd"
                  d="M5.22 14.78a.75.75 0 001.06 0l7.22-7.22v5.69a.75.75 0 001.5 0v-7.5a.75.75 0 00-.75-.75h-7.5a.75.75 0 000 1.5h5.69l-7.22 7.22a.75.75 0 000 1.06z"
                  clipRule="evenodd"
                ></path>
              </svg>
            </a>
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;
