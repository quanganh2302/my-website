/* Nội dung tái dùng NGUYÊN từ portfolio hiện tại (HeroSection / AboutMe /
   ProjectSection). Để trong lab để thử nghiệm không đụng bản gốc. */

export const hero = {
  badge: "Available for new opportunities",
  titleLead: "Hi. I'm",
  titleGradient: "Lucas Doan",
  subtitle:
    "First of all, it's wonderful to be here. WELCOME! My name is Doan Quang Anh, I am Vietnamese, currently living and working in Ha Noi. For every challenge or problem, I focus on understanding the core requirements and then choosing the most suitable technologies and techniques to deliver an effective solution.",
  primaryCta: { label: "View My Work", href: "#projects" },
  secondaryCta: { label: "My Resume", href: "#" },
};

export const about = {
  eyebrow: "How I work",
  title: "Always working with accuracy and transparency",
  subtitle:
    "From electrical engineering to software — I focus on core requirements first, then pick the right tools to ship effective solutions.",
  columns: [
    {
      icon: "brain",
      title: "AI & Computer Vision",
      desc: "Working with Python to build computer vision and image processing solutions.",
    },
    {
      icon: "app-window",
      title: "Desktop Development (.NET, C#)",
      desc: "Creating .NET/C# desktop applications for measurement and automated control.",
    },
    {
      icon: "code",
      title: "Web Development",
      desc: "Creating responsive and user-friendly websites with modern technologies.",
    },
  ],
  timeline: [
    "From 2024 onward, I have worked on developing C#/.NET Windows applications and Python solutions in automation systems, measurement systems and computer vision projects.",
    "From 2022 to 2023, I designed and developed front-end websites using ReactJS, JavaScript, working with REST APIs and building responsive interfaces.",
    "I started my career as an electrical engineer, then moved into programming through my interest in technology. Now I'm pursuing a Master's degree in Computer Science.",
  ],
};

export const projects = [
  {
    id: 1,
    eyebrow: "Vision + Machine Learning",
    title: "Point Data Acquisition & Intelligent Processing",
    description:
      "C# desktop application for high-speed point data acquisition and stitching, applying machine learning for outlier removal, data smoothing, and missing data completion.",
    image: "/projects/PSA.gif",
    tags: ["C#", "WPF", "UX/UI", "Python", "Pytorch", "OpenCV"],
    demoUrl: "#",
    githubUrl: "https://github.com/quanganh2302/Point_Scanner_Precitec_WPF",
    featured: true,
  },
  {
    id: 2,
    eyebrow: "Real-time Measurement",
    title: "Point Data Acquisition & Stitching",
    description:
      "C# desktop application that collects point-by-point data from a high-precision measurement sensor and stitches it into a large dataset, with basic processing for stable high-speed measurements.",
    image: "/projects/PointScanner.gif",
    tags: ["C#", "Winforms", "PLC", "Real-time Preview", "Data Processing"],
    demoUrl: "https://www.youtube.com/watch?v=tpXjvLFscr4",
    githubUrl: "https://github.com/quanganh2302/Point_Scanner_Precitec_Winforms",
    featured: true,
  },
  {
    id: 3,
    title: "Flying Spot Scanning Application",
    description:
      "C# desktop application for a high-precision surface measurement sensor, acquiring continuous scan data and building complete surface datasets with efficient handling for high-speed measurements.",
    image: "/projects/FSS.gif",
    tags: ["C#", ".NET", "Winforms", "PLC", "Real-time Preview", "Data Processing"],
    demoUrl: "https://www.youtube.com/watch?v=bVY6WFHX_78",
    githubUrl: "#",
    featured: false,
  },
  {
    id: 4,
    title: "Leak Test Application",
    description:
      "C# WinForms application for automated water leakage detection, integrating industrial communication and SQL-based data storage to monitor.",
    image: "/projects/leak_test.png",
    tags: ["C#", "Winforms", ".NET", "SQL", "Industrial Communication", "PLC"],
    demoUrl: "#",
    githubUrl: "#",
    featured: false,
  },
  {
    id: 5,
    eyebrow: "Creative / 3D Web",
    title: "My 3D Portfolio Website",
    description:
      "A personal website that integrates Three.js to enhance user experience by enabling interactive control of 3D models directly in the web environment.",
    image: "/projects/pallettown.png",
    tags: ["React", "Threejs", "TailwindCSS", "Blender"],
    demoUrl: "/pallettown",
    githubUrl: "#",
    featured: true,
  },
  {
    id: 6,
    title: "Education Center Manager",
    description:
      "Management app for an education center with authentication, role-based access, and a real-time dashboard tracking active students and revenue.",
    image: "/projects/ClassManager.png",
    tags: ["Next.js", "TypeScript", "Prisma", "Clerk", "Cloudinary", "Docker"],
    demoUrl: "#",
    githubUrl: "https://github.com/quanganh2302/Shoes-shop-home",
    featured: false,
  },
  {
    id: 7,
    title: "Repeat Point Measurement",
    description:
      "High-precision vision system for object detection and repeatability measurement using OpenCV.",
    image: "/projects/Ruler.gif",
    tags: ["C++", "C#", "WPF", "OpenCV", "MVVM"],
    demoUrl: "#",
    githubUrl:
      "https://github.com/quanganh2302/Repeated_Point_Measurement-Camera_Ruler_3000",
    featured: false,
  },
  {
    id: 8,
    title: "E-commerce Platform",
    description:
      "Full-featured e-commerce platform with user authentication and a product database.",
    image: "/projects/WondersShop.gif",
    tags: ["React", "Node.js", "TailwindCSS", "MySQL", "Express"],
    demoUrl: "#",
    githubUrl: "https://github.com/quanganh2302/Shoes-shop-home",
    featured: false,
  },
  {
    id: 9,
    eyebrow: "Full clone",
    title: "TSA Website Clone",
    description:
      "Full-featured clone of the Hanoi University of Science and Technology's TSA competency assessment website.",
    image: "/projects/tsa_clone.gif",
    tags: ["React", "HTML", "CSS", "Ant Design", "JavaScript", "Firebase"],
    demoUrl: "https://tsa-test.vercel.app/dang-nhap",
    githubUrl: "https://github.com/quanganh2302/tsa-test",
    featured: true,
  },
  {
    id: 10,
    title: "Control Motor App",
    description:
      "Application integrating optical measurement sensors to control corresponding motor axes.",
    image: "/projects/controlaxes.png",
    tags: ["C#", "Winforms", "PLC", "Material UI"],
    demoUrl: "https://www.youtube.com/watch?v=3qMprX11c4k",
    githubUrl: "https://github.com/quanganh2302/Motor_Control_4_Axis",
    featured: false,
  },
];

export const navItems = [
  { name: "Home", href: "#hero" },
  { name: "About", href: "#about" },
  { name: "Projects", href: "#projects" },
  { name: "Skills", href: "#skills" },
  { name: "Contact", href: "#contact" },
];
