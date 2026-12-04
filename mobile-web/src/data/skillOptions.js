export const LANGUAGE_OPTIONS = [
  'Python', 'JavaScript', 'TypeScript', 'Java', 'C++', 'C', 'C#', 'Go', 'Rust', 'Swift',
  'Kotlin', 'SQL', 'HTML/CSS', 'PHP', 'Ruby', 'Scala', 'R', 'MATLAB', 'Dart', 'Bash',
];

export const TECHNOLOGY_GROUPS = [
  { group: 'Frontend', items: ['React', 'Next.js', 'Vue', 'Angular', 'Svelte', 'Tailwind CSS', 'Redux', 'React Native', 'Flutter'] },
  { group: 'Backend', items: ['Node.js', 'Express', 'Django', 'Flask', 'FastAPI', 'Spring Boot', '.NET', 'GraphQL', 'REST APIs'] },
  { group: 'Databases', items: ['PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'Firebase'] },
  { group: 'Cloud and DevOps', items: ['AWS', 'Azure', 'Google Cloud', 'Docker', 'Kubernetes', 'Terraform', 'GitHub Actions', 'Linux', 'Vercel'] },
  { group: 'Tools', items: ['Git', 'GitHub', 'Jira', 'Figma', 'Postman', 'Jest', 'Selenium', 'Agile', 'VS Code'] },
];

// Data and ML libraries. These get their own "Libraries" row on the resume.
export const LIBRARY_OPTIONS = [
  'Pandas', 'NumPy', 'PyTorch', 'TensorFlow', 'scikit-learn', 'Keras', 'XGBoost', 'LightGBM', 'Matplotlib', 'Seaborn',
  'Plotly', 'SciPy', 'OpenCV', 'Hugging Face Transformers', 'LangChain', 'LlamaIndex', 'NLTK', 'spaCy', 'JAX', 'Ultralytics YOLO',
];

// Other spellings (lowercase) of the names above
export const LIBRARY_ALIASES = {
  'sklearn': 'scikit-learn',
  'scikit learn': 'scikit-learn',
  'sci-kit learn': 'scikit-learn',
  'torch': 'PyTorch',
  'cv2': 'OpenCV',
  'opencv-python': 'OpenCV',
  'huggingface': 'Hugging Face Transformers',
  'hugging face': 'Hugging Face Transformers',
  'llama index': 'LlamaIndex',
  'xg boost': 'XGBoost',
  'ultralytics': 'Ultralytics YOLO',
  'yolo': 'Ultralytics YOLO',
};
