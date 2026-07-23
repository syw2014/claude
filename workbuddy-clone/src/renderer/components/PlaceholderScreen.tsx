interface PlaceholderScreenProps {
  title: string
}

export function PlaceholderScreen({ title }: PlaceholderScreenProps) {
  return (
    <div className="placeholder-screen">
      <h1>{title}</h1>
      <p>即将推出</p>
    </div>
  )
}
