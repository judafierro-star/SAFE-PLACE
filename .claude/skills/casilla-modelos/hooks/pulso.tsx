import type { ClientModule } from 'claude-code'

// Punto que late suavemente mientras el modelo trabaja. Con «reducir movimiento» se queda quieto.
const Pulso: ClientModule<{ tonos: string[] }, number> = (props, surface) => {
  const { Text } = surface.elements
  if (surface.state === undefined) {
    let paso = 0
    surface.every(160, () => {
      if (surface.isWindowFocused && !surface.isMotionReduced) surface.setState(++paso)
    })
  }
  const ida = props.tonos.length - 1
  const n = (surface.state ?? 0) % (ida * 2)
  const i = surface.isMotionReduced ? 0 : n <= ida ? n : ida * 2 - n
  return <Text bold color={props.tonos[i]}>●</Text>
}

export default Pulso
