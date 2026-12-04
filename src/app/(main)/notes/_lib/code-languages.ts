/**
 * 코드 블록 언어 선택지. value 는 lowlight(common) 에 등록된 언어 이름이어야 한다.
 * editor-extensions.ts 의 createLowlight(common) 과 맞춰야 한다.
 */
export const CODE_LANGUAGES = [
  { value: "javascript", label: "JavaScript" },
  { value: "typescript", label: "TypeScript" },
  { value: "jsx", label: "JSX" },
  { value: "tsx", label: "TSX" },
  { value: "python", label: "Python" },
  { value: "java", label: "Java" },
  { value: "kotlin", label: "Kotlin" },
  { value: "c", label: "C" },
  { value: "cpp", label: "C++" },
  { value: "csharp", label: "C#" },
  { value: "go", label: "Go" },
  { value: "rust", label: "Rust" },
  { value: "swift", label: "Swift" },
  { value: "ruby", label: "Ruby" },
  { value: "php", label: "PHP" },
  { value: "r", label: "R" },
  { value: "sql", label: "SQL" },
  { value: "xml", label: "HTML / XML" },
  { value: "css", label: "CSS" },
  { value: "scss", label: "SCSS" },
  { value: "json", label: "JSON" },
  { value: "yaml", label: "YAML" },
  { value: "markdown", label: "Markdown" },
  { value: "bash", label: "Bash" },
  { value: "shell", label: "Shell 세션" },
  { value: "graphql", label: "GraphQL" },
  { value: "diff", label: "Diff" },
] as const;

/** 언어를 지정하지 않은 코드 블록(language: null)을 Select 에서 가리키는 값 */
export const PLAIN_TEXT = "plain";
