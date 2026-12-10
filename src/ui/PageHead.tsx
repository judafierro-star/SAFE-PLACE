import { useNav } from './nav'
import { IcBack } from './icons'
export function PageHead({ title }: { title: string }) {
  const { pop } = useNav()
  return (
    <>
      <div className="navbar"><button className="btn plain" onClick={pop} style={{ paddingLeft: 0 }}><IcBack width={22} height={22} /> Atrás</button></div>
      <h1 className="large-title">{title}</h1>
    </>
  )
}
