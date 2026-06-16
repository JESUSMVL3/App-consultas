import React, { useState, useEffect, useRef } from 'react';
import { 
  StyleSheet, 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  Switch, 
  ScrollView, 
  Alert, 
  Modal,
  Platform,
  StatusBar,
  LogBox,
  PanResponder
} from 'react-native';
import { Calendar, DateObject } from 'react-native-calendars';
import { Picker } from '@react-native-picker/picker';
import LottieView from 'lottie-react-native';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import Svg, { Circle, Line, Text as SvgText } from 'react-native-svg';
import { initializeApp } from 'firebase/app';
import { getDatabase, ref, set, onValue, off } from 'firebase/database';

// Ignorar advertencias específicas
LogBox.ignoreLogs([
  'Each child in a list should have a unique "key" prop',
]);

const firebaseConfig = {
  apiKey: "AIzaSyCCZDD-tlpF6-q_PyK6jgvVBA6RCtCnCFU",
  authDomain: "consulta-9102f.firebaseapp.com",
  databaseURL: "https://consulta-9102f-default-rtdb.firebaseio.com",
  projectId: "consulta-9102f",
  storageBucket: "consulta-9102f.appspot.com",  // Cambiado a .appspot.com
  messagingSenderId: "226346818554",
  appId: "1:226346818554:web:0561f264188904fc2b2243"
};

// Inicializa Firebase
const app = initializeApp(firebaseConfig);
const database = getDatabase(app);

interface Cita {
  id?: string;
  nombre: string;
  primerApellido: string;
  segundoApellido: string;
  curp: string;
  tramite: string;
  fecha: string;
  hora: string;
  fechaCompleta: string;
}

const RelojAnalogico = ({ tamaño, hora, minuto, alCambiarHora, alCambiarMinuto, modoEdicion, esPM, alternarAMPM, modoOscuro }) => {
  const referenciaReloj = useRef(null);
  const [manecillaActiva, setManecillaActiva] = useState(null);

  const calcularAngulo = (x, y) => {
    const centro = tamaño / 2;
    const angulo = Math.atan2(y - centro, x - centro) * (180 / Math.PI);
    return (angulo + 90 + 360) % 360;
  };

  const manejarMovimiento = (angulo) => {
    if (manecillaActiva === 'hora') {
      const nuevaHora = Math.floor(angulo / 30) % 12;
      alCambiarHora(nuevaHora);
    } else if (manecillaActiva === 'minuto') {
      const nuevoMinuto = Math.floor(angulo / 6) % 60;
      alCambiarMinuto(nuevoMinuto);
    }
  };

  const respondedorToque = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: (evt) => {
      const { locationX, locationY } = evt.nativeEvent;
      const centro = tamaño / 2;
      const distancia = Math.sqrt(
        Math.pow(locationX - centro, 2) + Math.pow(locationY - centro, 2)
      );
      
      if (distancia < tamaño * 0.4) {
        setManecillaActiva(modoEdicion);
      }
    },
    onPanResponderMove: (evt) => {
      if (manecillaActiva) {
        const { locationX, locationY } = evt.nativeEvent;
        const angulo = calcularAngulo(locationX, locationY);
        manejarMovimiento(angulo);
      }
    },
    onPanResponderRelease: () => {
      setManecillaActiva(null);
    },
  });

  const anguloHora = (hora % 12) * 30 + minuto * 0.5;
  const anguloMinuto = minuto * 6;

  return (
    <View ref={referenciaReloj} {...respondedorToque.panHandlers}>
      <Svg width={tamaño} height={tamaño}>
        {/* Cara del reloj */}
        <Circle cx={tamaño/2} cy={tamaño/2} r={tamaño/2 - 10} fill={modoOscuro ? "#333" : "#f0f0f0"} stroke={modoOscuro ? "#fff" : "#333"} strokeWidth="2" />
        
        {/* Marcas de horas */}
        {[...Array(12)].map((_, i) => {
          const angulo = i * 30;
          const x1 = tamaño/2 + (tamaño/2 - 20) * Math.sin(angulo * Math.PI / 180);
          const y1 = tamaño/2 - (tamaño/2 - 20) * Math.cos(angulo * Math.PI / 180);
          const x2 = tamaño/2 + (tamaño/2 - 10) * Math.sin(angulo * Math.PI / 180);
          const y2 = tamaño/2 - (tamaño/2 - 10) * Math.cos(angulo * Math.PI / 180);
          
          return (
            <Line 
              key={`marca-hora-${i}`}
              x1={x1} y1={y1} x2={x2} y2={y2}
              stroke={modoOscuro ? "#fff" : "#333"} 
              strokeWidth="2"
            />
          );
        })}
        
        {/* Manecilla de horas */}
        <Line
          x1={tamaño/2} y1={tamaño/2}
          x2={tamaño/2 + (tamaño * 0.3) * Math.sin(anguloHora * Math.PI / 180)}
          y2={tamaño/2 - (tamaño * 0.3) * Math.cos(anguloHora * Math.PI / 180)}
          stroke={modoEdicion === 'hora' ? '#007AFF' : (modoOscuro ? '#aaa' : '#888')}
          strokeWidth="6"
          strokeLinecap="round"
        />
        
        {/* Manecilla de minutos */}
        <Line
          x1={tamaño/2} y1={tamaño/2}
          x2={tamaño/2 + (tamaño * 0.45) * Math.sin(anguloMinuto * Math.PI / 180)}
          y2={tamaño/2 - (tamaño * 0.45) * Math.cos(anguloMinuto * Math.PI / 180)}
          stroke={modoEdicion === 'minuto' ? '#007AFF' : (modoOscuro ? '#aaa' : '#888')}
          strokeWidth="4"
          strokeLinecap="round"
        />
        
        {/* Círculo central */}
        <Circle cx={tamaño/2} cy={tamaño/2} r="8" fill="#007AFF" />
      </Svg>
      
      {/* Botón para cambiar AM/PM */}
      <TouchableOpacity 
        style={[
          styles.botonAMPM, 
          { 
            backgroundColor: modoOscuro ? '#444' : '#f0f0f0',
            borderColor: modoOscuro ? '#555' : '#ccc'
          }
        ]}
        onPress={alternarAMPM}
      >
        <Text style={{ 
          color: modoOscuro ? '#fff' : '#000',
          fontWeight: 'bold'
        }}>
          {esPM ? 'PM' : 'AM'}
        </Text>
      </TouchableOpacity>
    </View>
  );
};

const SelectorHora = ({ 
  horaInicial, 
  onConfirmar, 
  onCancelar, 
  modoOscuro 
}) => {
  const [horaTemporal, setHoraTemporal] = useState(horaInicial);
  const [esPM, setEsPM] = useState(horaInicial.getHours() >= 12);
  const [modoEdicion, setModoEdicion] = useState<'hora' | 'minuto'>('hora');

  const alternarAMPM = () => {
    const nuevaEsPM = !esPM;
    setEsPM(nuevaEsPM);
    
    let nuevaHora = horaTemporal.getHours();
    if (nuevaEsPM && nuevaHora < 12) {
      nuevaHora += 12;
    } else if (!nuevaEsPM && nuevaHora >= 12) {
      nuevaHora -= 12;
    }
    
    const nuevaFecha = new Date(horaTemporal);
    nuevaFecha.setHours(nuevaHora);
    setHoraTemporal(nuevaFecha);
  };

  const manejarCambioHora = (nuevaHora) => {
    let horaAjustada = nuevaHora;
    if (esPM && horaAjustada < 12) {
      horaAjustada += 12;
    } else if (!esPM && horaAjustada >= 12) {
      horaAjustada -= 12;
    }
    
    const nuevaFecha = new Date(horaTemporal);
    nuevaFecha.setHours(horaAjustada);
    setHoraTemporal(nuevaFecha);
  };

  const manejarCambioMinuto = (nuevoMinuto) => {
    const nuevaFecha = new Date(horaTemporal);
    nuevaFecha.setMinutes(nuevoMinuto);
    setHoraTemporal(nuevaFecha);
  };

  return (
    <Modal visible={true} transparent animationType="slide">
      <View style={styles.contenedorModal}>
        <View style={[styles.contenedorReloj, { backgroundColor: modoOscuro ? '#333' : '#fff' }]}>
          <View style={styles.encabezadoSelectorHora}>
            <Text style={{ color: modoOscuro ? '#fff' : '#000', fontSize: 18 }}>
              {modoEdicion === 'hora' ? 'Gire la manecilla de las horas' : 'Gire la manecilla de los minutos'}
            </Text>
          </View>

          <View style={styles.contenedorReloj}>
            <RelojAnalogico 
              tamaño={250}
              hora={horaTemporal.getHours() % 12}
              minuto={horaTemporal.getMinutes()}
              alCambiarHora={manejarCambioHora}
              alCambiarMinuto={manejarCambioMinuto}
              modoEdicion={modoEdicion}
              esPM={esPM}
              alternarAMPM={alternarAMPM}
              modoOscuro={modoOscuro}
            />
          </View>

          <View style={styles.selectorModo}>
            <TouchableOpacity
              style={[styles.botonModo, modoEdicion === 'hora' && styles.botonModoActivo]}
              onPress={() => setModoEdicion('hora')}
            >
              <Text style={{ color: modoEdicion === 'hora' ? '#fff' : (modoOscuro ? '#fff' : '#000') }}>
                Ajustar Horas
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.botonModo, modoEdicion === 'minuto' && styles.botonModoActivo]}
              onPress={() => setModoEdicion('minuto')}
            >
              <Text style={{ color: modoEdicion === 'minuto' ? '#fff' : (modoOscuro ? '#fff' : '#000') }}>
                Ajustar Minutos
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.mostrarHora}>
            <Text style={{ color: modoOscuro ? '#fff' : '#000', fontSize: 24, fontWeight: 'bold' }}>
              {horaTemporal.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </Text>
          </View>

          <View style={styles.pieSelectorHora}>
            <TouchableOpacity 
              style={styles.botonConfirmar}
              onPress={() => onConfirmar(horaTemporal)}
            >
              <Text style={{ color: '#fff', fontWeight: 'bold', fontSize: 16 }}>CONFIRMAR HORA</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.botonCancelarCalendario, { marginTop: 10 }]}
              onPress={onCancelar}
            >
              <Text style={{ color: modoOscuro ? '#fff' : '#000', fontWeight: 'bold' }}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default function App() {
  const [modoOscuro, setModoOscuro] = useState(false);
  const [nombre, setNombre] = useState('');
  const [primerApellido, setPrimerApellido] = useState('');
  const [segundoApellido, setSegundoApellido] = useState('');
  const [curp, setCurp] = useState('');
  const [tramite, setTramite] = useState('');
  const [fecha, setFecha] = useState(new Date());
  const [hora, setHora] = useState(new Date());
  const [mostrarCalendario, setMostrarCalendario] = useState(false);
  const [mostrarSelectorHora, setMostrarSelectorHora] = useState(false);
  const [animacionActual, setAnimacionActual] = useState(require('./assets/Calendario.json'));
  const [citasExistentes, setCitasExistentes] = useState<Cita[]>([]);
  
  const rutaArchivoCita = `${FileSystem.documentDirectory}cita.json`;

  // Efecto para cambiar la animación cuando cambie el modo oscuro
  useEffect(() => {
    setAnimacionActual(modoOscuro 
      ? require('./assets/Agenda.json') 
      : require('./assets/Calendario.json'));
  }, [modoOscuro]);

  // Cargar citas existentes de Firebase
  useEffect(() => {
    const cargarCitas = async () => {
      try {
        const citasRef = ref(database, 'citas');
        
        onValue(citasRef, (snapshot) => {
          const data = snapshot.val();
          if (data) {
            const citasArray = Object.keys(data).map(key => ({
              id: key,
              ...data[key]
            }));
            setCitasExistentes(citasArray);
          } else {
            setCitasExistentes([]);
          }
        });

        // Cargar también la cita local si existe
        const infoArchivo = await FileSystem.getInfoAsync(rutaArchivoCita);
        if (infoArchivo.exists) {
          const contenido = await FileSystem.readAsStringAsync(rutaArchivoCita);
          const citaCargada = JSON.parse(contenido);
          if (citaCargada) {
            setNombre(citaCargada.nombre);
            setPrimerApellido(citaCargada.primerApellido);
            setSegundoApellido(citaCargada.segundoApellido);
            setCurp(citaCargada.curp);
            setTramite(citaCargada.tramite);
            const [dia, mes, año] = citaCargada.fecha.split('/');
            setFecha(new Date(año, mes - 1, dia));
            setHora(new Date(citaCargada.fechaCompleta));
          }
        }
      } catch (error) {
        console.error('Error al cargar citas:', error);
      }
    };
    
    cargarCitas();

    return () => {
      const citasRef = ref(database, 'citas');
      off(citasRef);
    };
  }, []);

  const tramites = [
    'Reinscripción',
    'Estadias',
    'Pago de remedial',
    'Pago de mensualidad',
    'Becas',
    'Cambio de grupo',
    'Cambio de carrera',
    'Cambio de modalidad',
    'Entrega de papeles'
  ];

  const esFinDeSemana = (fecha: Date) => {
    const dia = fecha.getDay();
    return dia === 0 || dia === 6;
  };

  const obtenerFechasInhabilitadas = () => {
    const resultado: Record<string, {disabled: boolean, disableTouchEvent: boolean}> = {};
    const fechaActual = new Date();
    
    for (let i = 0; i < 60; i++) {
      const fecha = new Date(fechaActual);
      fecha.setDate(fechaActual.getDate() + i);
      
      if (esFinDeSemana(fecha)) {
        resultado[fecha.toISOString().split('T')[0]] = {
          disabled: true,
          disableTouchEvent: true
        };
      }
    }
    
    return resultado;
  };

  const validarNombre = (texto: string) => {
    let limpio = texto
      .toUpperCase()
      .replace(/[^A-ZÁÉÍÓÚÑ ]/g, '')
      .replace(/  +/g, ' ');
    setNombre(limpio);
  };

  const validarApellido = (texto: string, actualizador: React.Dispatch<React.SetStateAction<string>>) => {
    let limpio = texto
      .toUpperCase()
      .replace(/[^A-ZÁÉÍÓÚÑ ]/g, '')
      .replace(/  +/g, ' ');
    actualizador(limpio);
  };

  const validarCurp = (texto: string) => {
    let limpio = texto
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .substring(0, 18);
    
    setCurp(limpio);
  };

  const validarFecha = (fechaSeleccionada: Date) => {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    
    if (fechaSeleccionada < hoy || esFinDeSemana(fechaSeleccionada)) {
      Alert.alert(
        'Error', 
        esFinDeSemana(fechaSeleccionada) 
          ? 'No se pueden agendar citas los sábados o domingos' 
          : 'No puede seleccionar una fecha anterior al día actual'
      );
      return false;
    }
    
    return true;
  };

  const validarHora = (horaSeleccionada: Date) => {
    const ahora = new Date();
    const fechaSeleccionada = new Date(fecha);
    
    const esHoy = 
      fechaSeleccionada.getDate() === ahora.getDate() &&
      fechaSeleccionada.getMonth() === ahora.getMonth() &&
      fechaSeleccionada.getFullYear() === ahora.getFullYear();
    
    const horas = horaSeleccionada.getHours();
    const minutos = horaSeleccionada.getMinutes();
    
    if (horas < 8 || horas >= 20 || (horas === 19 && minutos > 45)) {
      Alert.alert('Error', 'El horario de atención es de 8:00 am a 8:00 pm');
      return false;
    }
    
    if (esHoy) {
      const horaEnMs = horaSeleccionada.getTime();
      const ahoraMas2Horas = ahora.getTime() + (2 * 60 * 60 * 1000);
      
      if (horaEnMs < ahoraMas2Horas) {
        Alert.alert('Error', 'Debe agendar la cita con al menos 2 horas de anticipación');
        return false;
      }
    }
    
    return true;
  };

  const guardarCita = async (nuevaCita: Cita) => {
    try {
      // Verificar si ya existe una cita a la misma hora
      const citasMismaFechaHora = citasExistentes.filter(cita => 
        cita.fecha === nuevaCita.fecha && 
        cita.hora === nuevaCita.hora
      );

      if (citasMismaFechaHora.length > 0) {
        Alert.alert('Error', 'Ya existe una cita agendada para esta fecha y hora');
        return false;
      }

      // Guardar en Firebase
      const nuevaCitaRef = ref(database, 'citas/' + nuevaCita.curp + '_' + Date.now());
      await set(nuevaCitaRef, nuevaCita);

      // También guardar localmente
      await FileSystem.writeAsStringAsync(rutaArchivoCita, JSON.stringify(nuevaCita));
      
      if (Platform.OS === 'android') {
        const permisos = await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();
        if (permisos.granted) {
          const uri = permisos.directoryUri;
          const uriArchivo = await FileSystem.StorageAccessFramework.createFileAsync(
            uri,
            'cita.json',
            'application/json'
          );
          await FileSystem.writeAsStringAsync(uriArchivo, JSON.stringify(nuevaCita));
        }
      } else if (Platform.OS === 'ios') {
        await Sharing.shareAsync(rutaArchivoCita);
      }
      
      return true;
    } catch (error) {
      console.error('Error al guardar la cita:', error);
      return false;
    }
  };

  const manejarGuardar = async () => {
    if (nombre.trim().length < 3) {
      Alert.alert('Error', 'El nombre debe tener al menos 3 letras');
      return;
    }
    
    if (primerApellido.trim().length < 2) {
      Alert.alert('Error', 'El primer apellido debe tener al menos 2 letras');
      return;
    }

    if (segundoApellido.trim().length < 4) {
      Alert.alert('Error', 'El segundo apellido debe tener al menos 4 letras');
      return;
    }
    
    if (curp.length !== 18) {
      Alert.alert('Error', 'La CURP debe tener exactamente 18 caracteres');
      return;
    }
    
    if (!tramite) {
      Alert.alert('Error', 'Por favor seleccione un trámite');
      return;
    }
    
    if (!validarFecha(fecha) || !validarHora(hora)) {
      return;
    }
    
    const nuevaCita: Cita = {
      nombre: nombre.trim(),
      primerApellido: primerApellido.trim(),
      segundoApellido: segundoApellido.trim(),
      curp,
      tramite,
      fecha: fecha.toLocaleDateString('es-ES'),
      hora: hora.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      fechaCompleta: new Date(
        fecha.getFullYear(),
        fecha.getMonth(),
        fecha.getDate(),
        hora.getHours(),
        hora.getMinutes()
      ).toString()
    };
    
    try {
      const exito = await guardarCita(nuevaCita);
      if (exito) {
        Alert.alert('Éxito', 'Cita agendada correctamente');
        reiniciarFormulario();
      }
    } catch (error) {
      Alert.alert('Error', 'No se pudo guardar la cita');
    }
  };

  const reiniciarFormulario = () => {
    setNombre('');
    setPrimerApellido('');
    setSegundoApellido('');
    setCurp('');
    setTramite('');
    setFecha(new Date());
    setHora(new Date());
  };

  const manejarSeleccionFecha = (dia: DateObject) => {
    const fechaSeleccionada = new Date(dia.year, dia.month - 1, dia.day);
    
    if (!validarFecha(fechaSeleccionada)) {
      return;
    }
    
    setFecha(fechaSeleccionada);
    
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    
    const esHoy = 
      fechaSeleccionada.getDate() === hoy.getDate() &&
      fechaSeleccionada.getMonth() === hoy.getMonth() &&
      fechaSeleccionada.getFullYear() === hoy.getFullYear();
    
    if (esHoy) {
      const ahora = new Date();
      const ahoraMas2Horas = new Date(ahora.getTime() + (2 * 60 * 60 * 1000));
      if (hora < ahoraMas2Horas) {
        setHora(new Date(ahoraMas2Horas.getTime()));
      }
    }
    
    setMostrarCalendario(false);
  };

  const renderizarCalendario = () => {
    return (
      <Modal visible={mostrarCalendario} transparent animationType="slide">
        <View style={styles.contenedorModal}>
          <View style={[styles.contenedorCalendario, { backgroundColor: modoOscuro ? '#333' : '#fff' }]}>
            <Calendar
              current={fecha.toISOString().split('T')[0]}
              minDate={new Date().toISOString().split('T')[0]}
              onDayPress={manejarSeleccionFecha}
              monthFormat={'MMMM yyyy'}
              hideArrows={false}
              firstDay={1}
              onPressArrowLeft={restarMes => restarMes()}
              onPressArrowRight={sumarMes => sumarMes()}
              disableAllTouchEventsForDisabledDays={true}
              enableSwipeMonths={true}
              theme={{
                backgroundColor: modoOscuro ? '#333' : '#fff',
                calendarBackground: modoOscuro ? '#333' : '#fff',
                textSectionTitleColor: modoOscuro ? '#fff' : '#000',
                selectedDayBackgroundColor: '#007AFF',
                selectedDayTextColor: '#fff',
                todayTextColor: '#007AFF',
                dayTextColor: modoOscuro ? '#fff' : '#000',
                textDisabledColor: '#888',
                arrowColor: modoOscuro ? '#fff' : '#000',
                disabledArrowColor: '#ccc',
                monthTextColor: modoOscuro ? '#fff' : '#000',
                indicatorColor: modoOscuro ? '#fff' : '#000',
              }}
              markedDates={{
                [fecha.toISOString().split('T')[0]]: { 
                  selected: true,
                  selectedColor: '#007AFF'
                },
                ...obtenerFechasInhabilitadas()
              }}
            />
            <TouchableOpacity 
              style={styles.botonCancelarCalendario} 
              onPress={() => setMostrarCalendario(false)}
            >
              <Text style={{ color: modoOscuro ? '#fff' : '#000', fontWeight: 'bold' }}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    );
  };

  const estilosDinamicos = {
    contenedor: {
      ...styles.contenedor,
      backgroundColor: modoOscuro ? '#121212' : '#fff',
    },
    titulo: {
      ...styles.titulo,
      color: modoOscuro ? '#fff' : '#000',
    },
    entrada: {
      ...styles.entrada,
      borderColor: modoOscuro ? '#555' : '#ccc',
      color: modoOscuro ? '#fff' : '#000',
      backgroundColor: modoOscuro ? '#333' : '#fff',
    },
    botonSelector: {
      ...styles.botonSelector,
      borderColor: modoOscuro ? '#555' : '#ccc',
      backgroundColor: modoOscuro ? '#333' : '#fff',
    },
    textoBotonSelector: {
      ...styles.textoBotonSelector,
      color: modoOscuro ? '#fff' : '#000',
    },
    etiqueta: {
      ...styles.etiqueta,
      color: modoOscuro ? '#fff' : '#000',
    },
    textoAlternador: {
      ...styles.textoAlternador,
      color: modoOscuro ? '#fff' : '#000',
    },
    botonCancelar: {
      ...styles.botonCancelar,
      backgroundColor: modoOscuro ? '#333' : '#f0f0f0',
      borderColor: modoOscuro ? '#555' : '#ccc',
    },
    textoBotonCancelar: {
      ...styles.textoBotonCancelar,
      color: modoOscuro ? '#fff' : '#000',
    },
    selector: {
      backgroundColor: modoOscuro ? '#333' : '#fff',
      color: modoOscuro ? '#fff' : '#000',
      borderWidth: 1,
      borderColor: modoOscuro ? '#555' : '#ccc',
      borderRadius: 5,
      marginBottom: 15,
    },
    itemCita: {
      ...styles.itemCita,
      backgroundColor: modoOscuro ? '#333' : '#f8f8f8',
      borderColor: modoOscuro ? '#555' : '#ddd'
    }
  };

  return (
    <ScrollView style={estilosDinamicos.contenedor}>
      <StatusBar style={modoOscuro ? 'light' : 'dark'} />
      
      <View style={styles.encabezado}>
        <View style={styles.contenedorAlternador}>
          <Text style={estilosDinamicos.textoAlternador}>Tema oscuro</Text>
          <Switch
            value={modoOscuro}
            onValueChange={() => setModoOscuro(!modoOscuro)}
          />
        </View>
      </View>
      
      <Text style={estilosDinamicos.titulo}>Agendar Cita</Text>
      
      <LottieView
        source={animacionActual}
        autoPlay
        loop
        style={styles.animacion}
      />
      
      <Text style={estilosDinamicos.etiqueta}>Nombre completo*</Text>
      <View style={styles.filaNombres}>
        <TextInput
          style={[estilosDinamicos.entrada, styles.entradaNombre]}
          placeholder="Nombre"
          placeholderTextColor={modoOscuro ? '#aaa' : '#888'}
          value={nombre}
          onChangeText={validarNombre}
          autoCapitalize="characters"
          autoCorrect={false}
        />
        <TextInput
          style={[estilosDinamicos.entrada, styles.entradaApellido]}
          placeholder="Primer apellido"
          placeholderTextColor={modoOscuro ? '#aaa' : '#888'}
          value={primerApellido}
          onChangeText={(texto) => validarApellido(texto, setPrimerApellido)}
          autoCapitalize="characters"
          autoCorrect={false}
        />
        <TextInput
          style={[estilosDinamicos.entrada, styles.entradaApellido]}
          placeholder="Segundo apellido"
          placeholderTextColor={modoOscuro ? '#aaa' : '#888'}
          value={segundoApellido}
          onChangeText={(texto) => validarApellido(texto, setSegundoApellido)}
          autoCapitalize="characters"
          autoCorrect={false}
        />
      </View>
      
      <Text style={estilosDinamicos.etiqueta}>CURP* (18 caracteres)</Text>
      <TextInput
        style={estilosDinamicos.entrada}
        placeholder="Ingrese su CURP"
        placeholderTextColor={modoOscuro ? '#aaa' : '#888'}
        value={curp}
        onChangeText={validarCurp}
        maxLength={18}
        autoCapitalize="characters"
        autoCorrect={false}
      />
      
      <Text style={estilosDinamicos.etiqueta}>Trámite*</Text>
      <View style={estilosDinamicos.selector}>
        <Picker
          selectedValue={tramite}
          onValueChange={(valorItem) => setTramite(valorItem)}
          dropdownIconColor={modoOscuro ? '#fff' : '#000'}
        >
          <Picker.Item label="Seleccione un trámite" value="" />
          {tramites.map((item, index) => (
            <Picker.Item key={`tramite-${index}`} label={item} value={item} />
          ))}
        </Picker>
      </View>
      
      <Text style={estilosDinamicos.etiqueta}>Fecha* (L-V)</Text>
      <TouchableOpacity 
        style={estilosDinamicos.botonSelector} 
        onPress={() => setMostrarCalendario(true)}
      >
        <Text style={estilosDinamicos.textoBotonSelector}>
          {fecha.toLocaleDateString('es-ES', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </Text>
      </TouchableOpacity>
      
      {renderizarCalendario()}
      
      <Text style={estilosDinamicos.etiqueta}>Hora* (8:00 am - 8:00 pm, mínimo 2 horas después)</Text>
      <TouchableOpacity 
        style={estilosDinamicos.botonSelector} 
        onPress={() => setMostrarSelectorHora(true)}
      >
        <Text style={estilosDinamicos.textoBotonSelector}>
          {hora.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </Text>
      </TouchableOpacity>
      
      {mostrarSelectorHora && (
        <SelectorHora
          horaInicial={hora}
          onConfirmar={(horaSeleccionada) => {
            if (validarHora(horaSeleccionada)) {
              setHora(horaSeleccionada);
              setMostrarSelectorHora(false);
            }
          }}
          onCancelar={() => setMostrarSelectorHora(false)}
          modoOscuro={modoOscuro}
        />
      )}
      
      <TouchableOpacity style={styles.boton} onPress={manejarGuardar}>
        <Text style={styles.textoBoton}>Guardar Cita</Text>
      </TouchableOpacity>
      
      <TouchableOpacity style={estilosDinamicos.botonCancelar} onPress={reiniciarFormulario}>
        <Text style={estilosDinamicos.textoBotonCancelar}>Cancelar</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    flex: 1,
    padding: 20,
  },
  encabezado: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: 20,
  },
  contenedorAlternador: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  animacion: {
    width: 200,
    height: 200,
    alignSelf: 'center',
    marginBottom: 20,
  },
  titulo: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 10,
    textAlign: 'center',
  },
  entrada: {
    height: 40,
    borderWidth: 1,
    marginBottom: 15,
    paddingHorizontal: 10,
    borderRadius: 5,
  },
  filaNombres: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  entradaNombre: {
    flex: 2,
    marginRight: 5,
  },
  entradaApellido: {
    flex: 1.5,
    marginRight: 5,
  },
  botonSelector: {
    height: 40,
    borderWidth: 1,
    marginBottom: 15,
    paddingHorizontal: 10,
    borderRadius: 5,
    justifyContent: 'center',
  },
  textoBotonSelector: {
    fontSize: 16,
  },
  boton: {
    backgroundColor: '#007AFF',
    padding: 15,
    borderRadius: 5,
    alignItems: 'center',
    marginBottom: 10,
  },
  textoBoton: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  botonCancelar: {
    padding: 15,
    borderRadius: 5,
    alignItems: 'center',
    marginBottom: 10,
    borderWidth: 1,
  },
  textoBotonCancelar: {
    fontWeight: 'bold',
    fontSize: 16,
  },
  textoAlternador: {
    fontSize: 14,
  },
  etiqueta: {
    marginBottom: 5,
    fontSize: 14,
  },
  contenedorModal: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  contenedorCalendario: {
    margin: 20,
    borderRadius: 10,
    padding: 15,
    width: '90%',
  },
  contenedorReloj: {
    margin: 20,
    borderRadius: 10,
    padding: 15,
    width: '90%',
    alignItems: 'center',
  },
  reloj: {
    marginVertical: 20,
  },
  encabezadoSelectorHora: {
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#ccc',
    alignItems: 'center',
    width: '100%',
  },
  selectorModo: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 15,
    width: '100%',
  },
  botonModo: {
    padding: 10,
    marginHorizontal: 10,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: '#ccc',
    minWidth: 120,
    alignItems: 'center',
  },
  botonModoActivo: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  mostrarHora: {
    marginBottom: 15,
  },
  pieSelectorHora: {
    padding: 15,
    borderTopWidth: 1,
    borderTopColor: '#ccc',
    alignItems: 'center',
    width: '100%',
  },
  botonConfirmar: {
    backgroundColor: '#007AFF',
    padding: 15,
    borderRadius: 5,
    width: '100%',
    alignItems: 'center',
  },
  botonCancelarCalendario: {
    marginTop: 15,
    padding: 10,
    borderRadius: 5,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ccc',
  },
  botonAMPM: {
    marginTop: 15,
    padding: 10,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
    width: 80,
    borderWidth: 1,
  },
  seccionCitas: {
    marginTop: 20,
    marginBottom: 15,
  },
  listaCitas: {
    maxHeight: 200,
  },
  itemCita: {
    padding: 10,
    marginBottom: 10,
    borderRadius: 5,
    borderWidth: 1,
  },
});