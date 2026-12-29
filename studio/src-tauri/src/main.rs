#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
use serialport::SerialPort;
use std::{io::Write, sync::Mutex, time::Duration};
type Link = Mutex<Option<Box<dyn SerialPort>>>;
#[tauri::command]
fn ports() -> Result<Vec<String>, String> {
    Ok(serialport::available_ports()
        .map_err(|e| e.to_string())?
        .into_iter()
        .map(|p| p.port_name)
        .collect())
}
#[tauri::command]
fn open(name: String, state: tauri::State<Link>) -> Result<(), String> {
    if !ports()?.contains(&name) {
        return Err("Port unavailable".into());
    }
    let mut port = serialport::new(name, 115200)
        .timeout(Duration::from_millis(80))
        .open()
        .map_err(|e| e.to_string())?;
    port.write_data_terminal_ready(true)
        .map_err(|e| e.to_string())?;
    *state.lock().unwrap() = Some(port);
    Ok(())
}
#[tauri::command]
fn close(state: tauri::State<Link>) {
    *state.lock().unwrap() = None;
}
#[tauri::command]
fn exchange(lines: Vec<String>, state: tauri::State<Link>) -> Result<String, String> {
    let mut lock = state.lock().unwrap();
    let p = lock.as_mut().ok_or("Disconnected")?;
    for line in lines {
        if line.len() > 31
            || !line
                .bytes()
                .all(|b| b.is_ascii_uppercase() || b.is_ascii_digit() || b" ?-".contains(&b))
        {
            return Err("Invalid command".into());
        }
        p.write_all(format!("{line}\n").as_bytes())
            .map_err(|e| e.to_string())?;
    }
    let n = p.bytes_to_read().map_err(|e| e.to_string())?.min(4096) as usize;
    if n == 0 {
        return Ok(String::new());
    }
    let mut data = vec![0; n];
    let read = p.read(&mut data).map_err(|e| e.to_string())?;
    Ok(String::from_utf8_lossy(&data[..read]).into_owned())
}
fn main() {
    tauri::Builder::default()
        .manage(Link::default())
        .invoke_handler(tauri::generate_handler![ports, open, close, exchange])
        .run(tauri::generate_context!())
        .expect("Unable to start Studio");
}
