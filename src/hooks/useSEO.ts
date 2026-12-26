import { useEffect } from 'react';
import { LABS } from '../data/labs';
import { SUBJECTS } from '../data/subjects';

interface SEOProps {
  title?: string;
  description?: string;
  canonical?: string;
  keywords?: string;
}

const BASE_TITLE = 'Prayogika — Free Interactive Science & Engineering Labs';
const BASE_URL   = 'https://practiclelab.dhurta.org';

function setMeta(name: string, content: string) {
  let el = document.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
  if (!el) { el = document.createElement('meta'); el.setAttribute('name', name); document.head.appendChild(el); }
  el.setAttribute('content', content);
}

function setOG(property: string, content: string) {
  let el = document.querySelector<HTMLMetaElement>(`meta[property="${property}"]`);
  if (!el) { el = document.createElement('meta'); el.setAttribute('property', property); document.head.appendChild(el); }
  el.setAttribute('content', content);
}

function setCanonical(href: string) {
  let el = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) { el = document.createElement('link'); el.setAttribute('rel', 'canonical'); document.head.appendChild(el); }
  el.setAttribute('href', href);
}

function setJsonLd(id: string, schema: object) {
  const scriptId = `jsonld-${id}`;
  let el = document.getElementById(scriptId) as HTMLScriptElement | null;
  if (!el) {
    el = document.createElement('script');
    el.id = scriptId;
    el.type = 'application/ld+json';
    document.head.appendChild(el);
  }
  el.textContent = JSON.stringify(schema);
}

function removeJsonLd(id: string) {
  document.getElementById(`jsonld-${id}`)?.remove();
}

interface LabMeta {
  name: string;
  subject: string;
  description: string;
  teaches: string[];
  boards: string[];
  educationalLevel: string;
}

const HAND_WRITTEN_META: Record<string, LabMeta> = {
  'pendulum': {
    name: 'Pendulum Lab',
    subject: 'Physics',
    description: 'Simple harmonic motion simulation — adjust length, gravity, and damping to explore the physics of oscillation.',
    teaches: ['Simple harmonic motion', 'Period formula T=2π√(L/g)', 'Effect of amplitude and length on period', 'Damping and energy dissipation'],
    boards: ['IGCSE', 'CBSE', 'JEE'],
    educationalLevel: 'Secondary Education',
  },
  'wave-interference': {
    name: 'Wave Interference',
    subject: 'Physics',
    description: 'Two-source wave interference pattern with real-time superposition, path difference, and nodal lines.',
    teaches: ['Constructive and destructive interference', 'Path difference and phase', 'Young\'s double-slit analogy', 'Superposition principle'],
    boards: ['IGCSE', 'CBSE', 'JEE'],
    educationalLevel: 'Secondary Education',
  },
  'projectile': {
    name: 'Projectile Motion',
    subject: 'Physics',
    description: 'Animated parabolic trajectory simulator — vary angle, initial speed, and gravitational field strength.',
    teaches: ['Parabolic trajectory', 'Range, max height, and time of flight', 'Independence of horizontal and vertical motion', 'Equations of motion under gravity'],
    boards: ['IGCSE', 'CBSE', 'JEE'],
    educationalLevel: 'Secondary Education',
  },
  'ohm-law': {
    name: 'Ohm\'s Law',
    subject: 'Physics',
    description: 'Animated circuit with electron flow visualization and live V-I characteristic graph.',
    teaches: ['Ohm\'s Law V = IR', 'Resistance and conductance', 'V-I graph interpretation', 'Current flow in a circuit'],
    boards: ['IGCSE', 'CBSE', 'JEE'],
    educationalLevel: 'Secondary Education',
  },
  'states-matter': {
    name: 'States of Matter',
    subject: 'Physics',
    description: 'Particle simulation of solid, liquid, and gas with interactive phase transition controls.',
    teaches: ['Particle arrangement in solids, liquids, gases', 'Effect of temperature and pressure', 'Kinetic theory of matter', 'Phase changes and intermolecular forces'],
    boards: ['IGCSE', 'CBSE'],
    educationalLevel: 'Secondary Education',
  },
  'electric-field': {
    name: 'Electric Field Visualizer',
    subject: 'Physics',
    description: '3D interactive point charge simulator — place charges and watch field lines update in real time.',
    teaches: ['Coulomb\'s law', 'Electric field lines', 'Superposition of fields', 'Potential and equipotential surfaces'],
    boards: ['CBSE', 'JEE', 'IB'],
    educationalLevel: 'Higher Secondary Education',
  },
  'orbital-mechanics': {
    name: 'Orbital Mechanics',
    subject: 'Physics',
    description: '3D n-body gravitational simulation — Earth orbit, solar system, figure-8, and binary star presets.',
    teaches: ['Newton\'s law of gravitation', 'Orbital period and radius', 'Kepler\'s laws', 'Escape velocity and gravitational potential energy'],
    boards: ['CBSE', 'JEE', 'IB'],
    educationalLevel: 'Higher Secondary Education',
  },
  'cathode-ray': {
    name: 'Cathode Ray Tube',
    subject: 'Physics',
    description: '7-step guided CRT experiment — apply electric and magnetic fields to measure the charge-to-mass ratio of the electron.',
    teaches: ['Cathode ray properties', 'Electric and magnetic deflection', 'e/m ratio measurement (Thomson experiment)', 'Motion of charged particles in fields'],
    boards: ['IGCSE', 'CBSE', 'JEE', 'IB'],
    educationalLevel: 'Higher Secondary Education',
  },
  'cell-structure': {
    name: 'Cell Structure Explorer',
    subject: 'Biology',
    description: 'Interactive annotated animal and plant cell — click any organelle to reveal its structure and function.',
    teaches: ['Animal and plant cell organelles', 'Nucleus, mitochondria, chloroplast', 'Cell wall vs cell membrane', 'Differences between animal and plant cells'],
    boards: ['IGCSE', 'CBSE', 'NEET'],
    educationalLevel: 'Secondary Education',
  },
  'dna-structure': {
    name: 'DNA Double Helix',
    subject: 'Biology',
    description: '3D rotating DNA molecule — inspect base pairs, hydrogen bonds, sugar-phosphate backbone, and helix parameters.',
    teaches: ['DNA double helix structure', 'Base pairing rules A-T G-C', 'Hydrogen bonds between bases', 'Antiparallel strands and nucleotides'],
    boards: ['IGCSE', 'CBSE', 'NEET'],
    educationalLevel: 'Secondary Education',
  },
  'molecule-vsepr': {
    name: 'Molecular VSEPR Lab',
    subject: 'Chemistry',
    description: '3D molecular geometry viewer for H₂O, NH₃, CH₄, CO₂, C₂H₄, C₆H₆, SF₆ — hybridization, polarity, and lone pairs.',
    teaches: ['VSEPR theory', 'Molecular geometry and bond angles', 'Hybridization (sp, sp2, sp3)', 'Polarity and dipole moment'],
    boards: ['IGCSE', 'CBSE', 'JEE', 'IB'],
    educationalLevel: 'Higher Secondary Education',
  },
  'periodic-table': {
    name: 'Interactive Periodic Table',
    subject: 'Chemistry',
    description: 'All 118 elements with electron configuration, atomic radius, electronegativity, and periodic trend visualization.',
    teaches: ['Periodic table groups and periods', 'Periodic trends: atomic radius, ionization energy, electronegativity', 'Electron configuration', 'Reactivity series'],
    boards: ['IGCSE', 'CBSE', 'JEE', 'NEET'],
    educationalLevel: 'Secondary Education',
  },
  'atom-builder': {
    name: 'Atom Builder',
    subject: 'Chemistry',
    description: 'Build atoms by adding protons, neutrons, and electrons — shell model, mass number, and ionic tendency.',
    teaches: ['Atomic structure: protons, neutrons, electrons', 'Electron shells and sub-shells', 'Isotopes and mass number', 'Ion formation and charge'],
    boards: ['IGCSE', 'CBSE', 'JEE', 'NEET'],
    educationalLevel: 'Secondary Education',
  },
  'titration': {
    name: 'Acid-Base Titration',
    subject: 'Chemistry',
    description: 'Burette simulator with animated drip — pH curve updates drop by drop for strong and weak acid/base combinations.',
    teaches: ['Acid-base titration procedure', 'pH curve interpretation', 'Equivalence point', 'Indicators and their pH ranges'],
    boards: ['IGCSE', 'CBSE', 'JEE'],
    educationalLevel: 'Secondary Education',
  },
  'crystal-structure': {
    name: 'Crystal Lattice Structures',
    subject: 'Chemistry',
    description: '3D crystal lattice viewer — NaCl ionic, Diamond covalent, FCC Copper, and BCC Iron unit cells.',
    teaches: ['Crystal lattice types', 'NaCl ionic structure', 'Diamond covalent lattice', 'FCC and BCC metallic structures'],
    boards: ['IGCSE', 'CBSE', 'JEE', 'IB'],
    educationalLevel: 'Higher Secondary Education',
  },
  'atomic-orbital': {
    name: '3D Atomic Orbitals',
    subject: 'Chemistry',
    description: 'Hydrogen atomic orbitals visualized as 3D probability-density clouds — 1s, 2p, 3d with phase coloring.',
    teaches: ['Quantum mechanical model of the atom', 'Shapes of s, p, and d orbitals', 'Probability density and electron clouds', 'Phase and nodes in orbitals'],
    boards: ['CBSE', 'JEE', 'IB'],
    educationalLevel: 'Higher Secondary Education',
  },
  'rutherford-scattering': {
    name: 'Rutherford Gold Foil',
    subject: 'Chemistry',
    description: '3D Geiger-Marsden experiment — alpha particle scattering, Thomson vs Rutherford nuclear model discovery.',
    teaches: ['Rutherford scattering experiment', 'Nuclear model of the atom', 'Alpha particle deflection', 'Thomson vs Rutherford model comparison'],
    boards: ['IGCSE', 'CBSE', 'JEE', 'IB'],
    educationalLevel: 'Secondary Education',
  },
  'fractional-distillation': {
    name: 'Fractional Distillation',
    subject: 'Chemistry',
    description: '3D fractionating column — click crude oil fractions from refinery gas to bitumen with boiling points.',
    teaches: ['Fractional distillation of crude oil', 'Petroleum fractions and their uses', 'Boiling point and carbon chain length', 'Alkanes and hydrocarbons'],
    boards: ['IGCSE', 'CBSE'],
    educationalLevel: 'Secondary Education',
  },
  'electrolysis': {
    name: 'Electrolysis of Water',
    subject: 'Chemistry',
    description: 'H-tube electrolysis with animated gas bubbles — verify H₂:O₂ = 2:1 ratio; vary voltage and electrolyte.',
    teaches: ['Electrolysis process', 'Products at cathode and anode', 'H₂:O₂ volume ratio 2:1', 'Role of electrolyte and voltage'],
    boards: ['IGCSE', 'CBSE', 'JEE'],
    educationalLevel: 'Secondary Education',
  },
  'rate-of-reaction': {
    name: 'Rate of Reaction',
    subject: 'Chemistry',
    description: 'Marble chips and HCl reaction — vary concentration and temperature; plot CO₂ volume vs time.',
    teaches: ['Factors affecting reaction rate', 'Effect of concentration on rate', 'Effect of temperature on rate', 'Collision theory'],
    boards: ['IGCSE', 'CBSE'],
    educationalLevel: 'Secondary Education',
  },
  'rusting': {
    name: 'Rusting of Iron',
    subject: 'Chemistry',
    description: 'Progressive corrosion simulation — moisture, oxygen, and salt sliders show electrochemical rusting mechanism.',
    teaches: ['Conditions for rusting (water and oxygen)', 'Electrochemical corrosion', 'Effect of salt as electrolyte', 'Prevention of rusting'],
    boards: ['IGCSE', 'CBSE'],
    educationalLevel: 'Secondary Education',
  },
  'balancing-equations': {
    name: 'Balancing Chemical Equations',
    subject: 'Chemistry',
    description: 'Adjust coefficients with live atom tally — 6 equations across difficulty from combustion to redox.',
    teaches: ['Law of conservation of mass', 'Balancing chemical equations', 'Atom counting and coefficients', 'Types of chemical reactions'],
    boards: ['IGCSE', 'CBSE', 'JEE', 'NEET'],
    educationalLevel: 'Secondary Education',
  },
  'trig-circle': {
    name: 'Trigonometric Circle',
    subject: 'Mathematics',
    description: 'Interactive unit circle — drag the angle; sin, cos, tan values and wave visualization update live.',
    teaches: ['Unit circle definition of sin, cos, tan', 'Radian measure and degree conversion', 'Trigonometric values in four quadrants', 'Sine and cosine wave visualization'],
    boards: ['IGCSE', 'CBSE', 'JEE'],
    educationalLevel: 'Secondary Education',
  },
  'surface-plotter': {
    name: '3D Surface Plotter',
    subject: 'Mathematics',
    description: 'Plot z = f(x, y) in 3D — type any mathematical expression, choose colourmap, animate with time variable.',
    teaches: ['3D function visualization', 'Partial derivatives and gradients', 'Surface topology', 'Mathematical modeling with functions of two variables'],
    boards: ['IGCSE', 'CBSE', 'JEE', 'IB'],
    educationalLevel: 'Higher Secondary Education',
  },
  'optics-ray': {
    name: 'Optics Ray Diagram',
    subject: 'Physics',
    description: 'Concave and convex lenses and mirrors — drag objects and focal points; image traces live with lens formula.',
    teaches: ['Ray optics: refraction and reflection', 'Lens formula 1/v − 1/u = 1/f', 'Concave and convex mirrors and lenses', 'Real and virtual images, magnification'],
    boards: ['IGCSE', 'CBSE', 'JEE'],
    educationalLevel: 'Secondary Education',
  },
  'cell-osmosis': {
    name: 'Cell Osmosis',
    subject: 'Biology',
    description: 'Animated particle osmosis across a semi-permeable membrane — hypotonic, isotonic and hypertonic solutions.',
    teaches: ['Osmosis and diffusion', 'Hypotonic, isotonic, hypertonic solutions', 'Semi-permeable membrane', 'Turgor pressure and plasmolysis'],
    boards: ['IGCSE', 'CBSE', 'NEET'],
    educationalLevel: 'Secondary Education',
  },
  'photosynthesis': {
    name: 'Photosynthesis Simulator',
    subject: 'Biology',
    description: 'Blackman limiting factor model — explore light intensity, CO₂ and temperature effects on photosynthesis rate.',
    teaches: ['Limiting factors of photosynthesis', 'Effect of light intensity on rate', 'Effect of CO₂ concentration', 'Effect of temperature on enzyme activity'],
    boards: ['IGCSE', 'CBSE', 'NEET'],
    educationalLevel: 'Secondary Education',
  },
  'gas-laws': {
    name: 'Gas Laws Lab',
    subject: 'Chemistry',
    description: "Boyle's, Charles's and Gay-Lussac's laws with animated particle piston and live P-V-T graphs.",
    teaches: ["Boyle's Law: P ∝ 1/V at constant T", "Charles's Law: V ∝ T at constant P", "Gay-Lussac's Law: P ∝ T at constant V", 'Combined and ideal gas law PV = nRT'],
    boards: ['IGCSE', 'CBSE', 'JEE', 'IB'],
    educationalLevel: 'Secondary Education',
  },
  'magnetic-field': {
    name: 'Magnetic Field Simulator',
    subject: 'Physics',
    description: 'Bar magnet, two magnets, solenoid, and straight wire modes with animated field lines and Lorentz force.',
    teaches: ['Magnetic field patterns around bar magnets', 'Field inside a solenoid', 'Right-hand rule for current-carrying conductors', 'Lorentz force on a moving charge'],
    boards: ['CBSE', 'JEE', 'IB'],
    educationalLevel: 'Higher Secondary Education',
  },
  'doppler-effect': {
    name: 'Doppler Effect',
    subject: 'Physics',
    description: 'Moving source with expanding wave circles — Mach cone at supersonic speeds; fobs = f₀v/(v ± vs).',
    teaches: ['Doppler effect for sound', 'Observed frequency formula', 'Blue shift and red shift', 'Mach number and shock waves'],
    boards: ['CBSE', 'JEE', 'IB'],
    educationalLevel: 'Higher Secondary Education',
  },
  'enzyme-kinetics': {
    name: 'Enzyme Kinetics',
    subject: 'Biology',
    description: 'Michaelis-Menten kinetics — explore Vmax, Km, pH effect, temperature denaturation and inhibitor types.',
    teaches: ['Michaelis-Menten equation v = Vmax[S]/(Km+[S])', 'Competitive and non-competitive inhibition', 'Effect of pH on enzyme activity', 'Temperature and denaturation'],
    boards: ['CBSE', 'NEET', 'IB'],
    educationalLevel: 'Higher Secondary Education',
  },
  'reaction-rates': {
    name: 'Reaction Rates',
    subject: 'Chemistry',
    description: 'Arrhenius equation with Maxwell-Boltzmann distribution — concentration, temperature and catalyst effects.',
    teaches: ['Arrhenius equation k = Ae^(−Ea/RT)', 'Maxwell-Boltzmann energy distribution', 'Activation energy and catalyst', 'Effect of concentration and temperature on rate'],
    boards: ['CBSE', 'JEE', 'IB'],
    educationalLevel: 'Higher Secondary Education',
  },
  'galvanic-cell': {
    name: 'Galvanic Cell',
    subject: 'Chemistry',
    description: 'Electrochemical cell with animated electron flow and ion migration — 4 metal pair presets with live EMF.',
    teaches: ['Galvanic cell: anode and cathode', 'Standard electrode potential', 'E°cell = E°cathode − E°anode', 'Salt bridge and ion migration'],
    boards: ['CBSE', 'JEE', 'IB'],
    educationalLevel: 'Higher Secondary Education',
  },
  'capacitor': {
    name: 'RC Capacitor Circuit',
    subject: 'Physics',
    description: 'RC charge and discharge simulation — live V(t) graph, τ=RC time constant, animated current arrows.',
    teaches: ['Capacitor charging and discharging', 'Time constant τ = RC', 'Exponential growth and decay V(t) = V₀(1−e^(−t/τ))', 'Energy stored in a capacitor'],
    boards: ['CBSE', 'JEE', 'IB'],
    educationalLevel: 'Higher Secondary Education',
  },
  'function-plotter': {
    name: 'Function Plotter',
    subject: 'Mathematics',
    description: 'Plot any f(x) with live derivative overlay, root finder (bisection method), and 6 preset functions.',
    teaches: ['Graphical representation of functions', 'Derivatives as slopes of tangent lines', 'Root finding and zeros', 'Mathematical functions: sin, cos, exp, ln'],
    boards: ['IGCSE', 'CBSE', 'JEE', 'IB'],
    educationalLevel: 'Secondary Education',
  },
  'statistics-viz': {
    name: 'Statistics Visualizer',
    subject: 'Mathematics',
    description: 'Normal, Binomial and Poisson distributions — adjust parameters; overlay CDF; show mean, variance, std.',
    teaches: ['Normal distribution and bell curve', 'Binomial distribution probability', 'Poisson distribution', 'Mean, variance and standard deviation'],
    boards: ['CBSE', 'JEE', 'IB'],
    educationalLevel: 'Higher Secondary Education',
  },
  'geometry-explorer': {
    name: 'Geometry Explorer',
    subject: 'Mathematics',
    description: 'Interactive 2D geometry canvas — draw points, lines, circles, polygons; auto-computes distances and areas.',
    teaches: ['Points, lines and angles in 2D geometry', 'Circle properties and arc length', 'Polygon area using Shoelace formula', 'Distance formula and geometric constructions'],
    boards: ['IGCSE', 'CBSE', 'JEE'],
    educationalLevel: 'Secondary Education',
  },
  'mitosis': {
    name: 'Mitosis Simulation',
    subject: 'Biology',
    description: '6-phase animated cell division — Interphase, Prophase, Metaphase, Anaphase, Telophase, Cytokinesis.',
    teaches: ['Stages of mitosis', 'Chromosome behaviour in each phase', 'Spindle fibre formation', 'Cell plate formation and cytokinesis'],
    boards: ['IGCSE', 'CBSE', 'NEET'],
    educationalLevel: 'Secondary Education',
  },
  'genetics-punnett': {
    name: 'Genetics Punnett Square',
    subject: 'Biology',
    description: "Monohybrid and dihybrid Mendelian crosses — phenotype and genotype ratios with 3 Mendel's trait presets.",
    teaches: ["Mendel's laws of inheritance", 'Dominant and recessive alleles', 'Monohybrid cross 3:1 ratio', 'Dihybrid cross 9:3:3:1 ratio'],
    boards: ['IGCSE', 'CBSE', 'NEET'],
    educationalLevel: 'Secondary Education',
  },
  'thermodynamics': {
    name: 'Thermodynamic Processes',
    subject: 'Physics',
    description: 'Isothermal, isobaric, isochoric and adiabatic processes with a live P-V diagram, heat, work and internal energy.',
    teaches: ['First law of thermodynamics', 'Work as area under the P-V curve', 'Isothermal, isobaric, isochoric and adiabatic processes', 'Heat capacity and the ratio of specific heats'],
    boards: ['CBSE', 'JEE', 'B.Tech'],
    educationalLevel: 'Higher Secondary Education',
  },
  'beam-statics': {
    name: 'Beam Statics',
    subject: 'Physics',
    description: 'Loaded beams and cantilevers: support reactions with shear force and bending moment diagrams.',
    teaches: ['Equilibrium of forces and moments', 'Support reactions', 'Shear force diagrams', 'Bending moment diagrams'],
    boards: ['CBSE', 'JEE', 'B.Tech'],
    educationalLevel: 'Higher Secondary Education',
  },
  'vector-fields': {
    name: 'Vector Fields',
    subject: 'Mathematics',
    description: '2D vector field visualizer — 6 field types with animated particle flow and streamline integration.',
    teaches: ['Vector fields: definition and visualization', 'Divergence and curl concepts', 'Field patterns: uniform, rotational, source/sink', 'Streamlines and particle trajectories'],
    boards: ['CBSE', 'JEE', 'IB'],
    educationalLevel: 'Higher Secondary Education',
  },
};

// every other lab takes its metadata from the catalogue
export const LAB_META: Record<string, LabMeta> = {
  ...Object.fromEntries(LABS.map(l => [l.id, {
    name: l.title, subject: SUBJECTS[l.subject].label, description: l.description,
    teaches: l.tags, boards: l.syllabus, educationalLevel: l.syllabus.join(', '),
  }])),
  ...HAND_WRITTEN_META,
};

export function useSEO({ title, description, canonical, keywords }: SEOProps) {
  useEffect(() => {
    const pageTitle = title ? `${title} | Prayogika` : BASE_TITLE;
    document.title = pageTitle;

    if (description) {
      setMeta('description', description);
      setOG('og:description', description);
      setMeta('twitter:description', description);
    }
    if (keywords) setMeta('keywords', keywords);
    if (canonical) {
      const url = `${BASE_URL}${canonical}`;
      setCanonical(url);
      setOG('og:url', url);
    }
    setOG('og:title', pageTitle);
    setMeta('twitter:title', pageTitle);

    // Inject per-lab structured data for /lab/:id routes
    const labMatch = canonical?.match(/^\/lab\/([^/]+)$/);
    if (labMatch) {
      const labId = labMatch[1];
      const lab = LAB_META[labId];
      if (lab) {
        const labUrl = `${BASE_URL}/lab/${labId}`;

        setJsonLd('lab-breadcrumb', {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          'itemListElement': [
            { '@type': 'ListItem', 'position': 1, 'name': 'Home', 'item': BASE_URL },
            { '@type': 'ListItem', 'position': 2, 'name': 'Labs', 'item': `${BASE_URL}/labs` },
            { '@type': 'ListItem', 'position': 3, 'name': lab.name, 'item': labUrl },
          ],
        });

        setJsonLd('lab-learning-resource', {
          '@context': 'https://schema.org',
          '@type': 'LearningResource',
          '@id': `${labUrl}#lab`,
          'name': lab.name,
          'description': lab.description,
          'url': labUrl,
          'learningResourceType': ['Simulation', 'Interactive Lab', 'Science Experiment'],
          'educationalLevel': lab.educationalLevel,
          'teaches': lab.teaches,
          'inLanguage': 'en',
          'isAccessibleForFree': true,
          'educationalAlignment': lab.boards.map(board => ({
            '@type': 'AlignmentObject',
            'alignmentType': 'educationalFramework',
            'targetName': board,
          })),
          'audience': {
            '@type': 'EducationalAudience',
            'educationalRole': 'student',
            'audienceType': lab.boards.map(b => `${b} students`).join(', '),
          },
          'about': {
            '@type': 'Thing',
            'name': lab.subject,
          },
          'isPartOf': {
            '@type': 'WebSite',
            'name': 'Prayogika Labs',
            'url': BASE_URL,
          },
          'provider': {
            '@type': 'Organization',
            'name': 'Dhurta.org',
            'url': 'https://dhurta.org',
          },
        });
      }
    } else {
      // Clean up lab-specific schemas when navigating away
      removeJsonLd('lab-breadcrumb');
      removeJsonLd('lab-learning-resource');
    }

    return () => {
      removeJsonLd('lab-breadcrumb');
      removeJsonLd('lab-learning-resource');
    };
  }, [title, description, canonical, keywords]);
}
