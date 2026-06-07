const { getDb } = require('../src/database');
const { v4: uuidv4 } = require('uuid');
const { now, nowDate, addDays } = require('../src/utils/date');

async function init() {
  const db = await getDb();

  db.exec(`
    CREATE TABLE IF NOT EXISTS owners (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS pets (
      id TEXT PRIMARY KEY,
      owner_id TEXT NOT NULL,
      name TEXT NOT NULL,
      species TEXT NOT NULL,
      breed TEXT,
      gender TEXT,
      birthday TEXT,
      weight REAL,
      allergies TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (owner_id) REFERENCES owners(id)
    );

    CREATE TABLE IF NOT EXISTS vaccines (
      id TEXT PRIMARY KEY,
      pet_id TEXT NOT NULL,
      vaccine_name TEXT NOT NULL,
      vaccine_date TEXT NOT NULL,
      next_date TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (pet_id) REFERENCES pets(id)
    );

    CREATE TABLE IF NOT EXISTS departments (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT
    );

    CREATE TABLE IF NOT EXISTS doctors (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      department_id TEXT NOT NULL,
      title TEXT,
      phone TEXT,
      FOREIGN KEY (department_id) REFERENCES departments(id)
    );

    CREATE TABLE IF NOT EXISTS schedules (
      id TEXT PRIMARY KEY,
      doctor_id TEXT NOT NULL,
      date TEXT NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      capacity INTEGER NOT NULL DEFAULT 10,
      created_at TEXT NOT NULL,
      FOREIGN KEY (doctor_id) REFERENCES doctors(id)
    );

    CREATE TABLE IF NOT EXISTS slots (
      id TEXT PRIMARY KEY,
      schedule_id TEXT NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      total INTEGER NOT NULL DEFAULT 5,
      remaining INTEGER NOT NULL DEFAULT 5,
      status TEXT NOT NULL DEFAULT 'available',
      version INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (schedule_id) REFERENCES schedules(id)
    );

    CREATE TABLE IF NOT EXISTS appointments (
      id TEXT PRIMARY KEY,
      pet_id TEXT NOT NULL,
      owner_id TEXT NOT NULL,
      slot_id TEXT NOT NULL,
      doctor_id TEXT NOT NULL,
      department_id TEXT NOT NULL,
      appointment_date TEXT NOT NULL,
      appointment_time TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      is_emergency INTEGER NOT NULL DEFAULT 0,
      queue_number INTEGER,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (pet_id) REFERENCES pets(id),
      FOREIGN KEY (owner_id) REFERENCES owners(id),
      FOREIGN KEY (slot_id) REFERENCES slots(id),
      FOREIGN KEY (doctor_id) REFERENCES doctors(id),
      FOREIGN KEY (department_id) REFERENCES departments(id)
    );

    CREATE TABLE IF NOT EXISTS checkins (
      id TEXT PRIMARY KEY,
      appointment_id TEXT NOT NULL,
      checkin_time TEXT,
      status TEXT NOT NULL DEFAULT 'waiting',
      called_time TEXT,
      visit_start_time TEXT,
      visit_end_time TEXT,
      miss_count INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (appointment_id) REFERENCES appointments(id)
    );

    CREATE TABLE IF NOT EXISTS medical_records (
      id TEXT PRIMARY KEY,
      appointment_id TEXT NOT NULL,
      pet_id TEXT NOT NULL,
      doctor_id TEXT NOT NULL,
      subjective TEXT,
      objective TEXT,
      assessment TEXT,
      plan TEXT,
      soap_json TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (appointment_id) REFERENCES appointments(id),
      FOREIGN KEY (pet_id) REFERENCES pets(id),
      FOREIGN KEY (doctor_id) REFERENCES doctors(id)
    );

    CREATE TABLE IF NOT EXISTS prescriptions (
      id TEXT PRIMARY KEY,
      record_id TEXT NOT NULL,
      medicine_name TEXT NOT NULL,
      dosage TEXT,
      frequency TEXT,
      duration TEXT,
      notes TEXT,
      FOREIGN KEY (record_id) REFERENCES medical_records(id)
    );

    CREATE TABLE IF NOT EXISTS lab_orders (
      id TEXT PRIMARY KEY,
      record_id TEXT NOT NULL,
      test_name TEXT NOT NULL,
      test_result TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      notes TEXT,
      FOREIGN KEY (record_id) REFERENCES medical_records(id)
    );

    CREATE TABLE IF NOT EXISTS follow_ups (
      id TEXT PRIMARY KEY,
      record_id TEXT NOT NULL,
      follow_date TEXT,
      notes TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      FOREIGN KEY (record_id) REFERENCES medical_records(id)
    );

    CREATE TABLE IF NOT EXISTS price_items (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      price REAL NOT NULL,
      description TEXT
    );

    CREATE TABLE IF NOT EXISTS bills (
      id TEXT PRIMARY KEY,
      appointment_id TEXT,
      owner_id TEXT NOT NULL,
      total_amount REAL NOT NULL DEFAULT 0,
      discount REAL NOT NULL DEFAULT 0,
      final_amount REAL NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'pending',
      paid_time TEXT,
      payment_method TEXT,
      transaction_id TEXT,
      FOREIGN KEY (appointment_id) REFERENCES appointments(id),
      FOREIGN KEY (owner_id) REFERENCES owners(id)
    );

    CREATE TABLE IF NOT EXISTS bill_items (
      id TEXT PRIMARY KEY,
      bill_id TEXT NOT NULL,
      price_item_id TEXT,
      item_name TEXT NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1,
      unit_price REAL NOT NULL,
      subtotal REAL NOT NULL,
      FOREIGN KEY (bill_id) REFERENCES bills(id),
      FOREIGN KEY (price_item_id) REFERENCES price_items(id)
    );

    CREATE TABLE IF NOT EXISTS receipts (
      id TEXT PRIMARY KEY,
      bill_id TEXT NOT NULL,
      receipt_no TEXT NOT NULL UNIQUE,
      content_json TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (bill_id) REFERENCES bills(id)
    );

    CREATE TABLE IF NOT EXISTS reports (
      id TEXT PRIMARY KEY,
      record_id TEXT,
      pet_id TEXT NOT NULL,
      report_type TEXT NOT NULL,
      file_name TEXT NOT NULL,
      file_path TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (record_id) REFERENCES medical_records(id),
      FOREIGN KEY (pet_id) REFERENCES pets(id)
    );
  `);

  const dept1Id = uuidv4();
  const dept2Id = uuidv4();

  db.prepare('INSERT INTO departments (id, name, description) VALUES (?, ?, ?)').run(
    dept1Id, '内科', '宠物内科诊疗，处理常见疾病'
  );
  db.prepare('INSERT INTO departments (id, name, description) VALUES (?, ?, ?)').run(
    dept2Id, '外科', '宠物外科手术及创伤处理'
  );

  const doc1Id = uuidv4();
  const doc2Id = uuidv4();
  const doc3Id = uuidv4();
  const doc4Id = uuidv4();

  db.prepare('INSERT INTO doctors (id, name, department_id, title, phone) VALUES (?, ?, ?, ?, ?)').run(
    doc1Id, '张医生', dept1Id, '主任医师', '13800138001'
  );
  db.prepare('INSERT INTO doctors (id, name, department_id, title, phone) VALUES (?, ?, ?, ?, ?)').run(
    doc2Id, '李医生', dept1Id, '副主任医师', '13800138002'
  );
  db.prepare('INSERT INTO doctors (id, name, department_id, title, phone) VALUES (?, ?, ?, ?, ?)').run(
    doc3Id, '王医生', dept2Id, '主任医师', '13800138003'
  );
  db.prepare('INSERT INTO doctors (id, name, department_id, title, phone) VALUES (?, ?, ?, ?, ?)').run(
    doc4Id, '赵医生', dept2Id, '主治医师', '13800138004'
  );

  const owner1Id = uuidv4();
  const owner2Id = uuidv4();

  db.prepare('INSERT INTO owners (id, name, phone, email, created_at) VALUES (?, ?, ?, ?, ?)').run(
    owner1Id, '陈小明', '13900139001', 'chen@example.com', now()
  );
  db.prepare('INSERT INTO owners (id, name, phone, email, created_at) VALUES (?, ?, ?, ?, ?)').run(
    owner2Id, '刘小红', '13900139002', 'liu@example.com', now()
  );

  const pet1Id = uuidv4();
  const pet2Id = uuidv4();
  const pet3Id = uuidv4();

  db.prepare('INSERT INTO pets (id, owner_id, name, species, breed, gender, birthday, weight, allergies, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(
    pet1Id, owner1Id, '旺财', '狗', '金毛', '公', '2020-05-10', 25.5, '青霉素过敏', now()
  );
  db.prepare('INSERT INTO pets (id, owner_id, name, species, breed, gender, birthday, weight, allergies, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(
    pet2Id, owner1Id, '咪咪', '猫', '英短', '母', '2021-08-15', 4.2, null, now()
  );
  db.prepare('INSERT INTO pets (id, owner_id, name, species, breed, gender, birthday, weight, allergies, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(
    pet3Id, owner2Id, '豆豆', '狗', '泰迪', '公', '2022-03-20', 6.8, null, now()
  );

  const priceItem1Id = uuidv4();
  const priceItem2Id = uuidv4();
  const priceItem3Id = uuidv4();
  const priceItem4Id = uuidv4();
  const priceItem5Id = uuidv4();

  db.prepare('INSERT INTO price_items (id, name, category, price, description) VALUES (?, ?, ?, ?, ?)').run(
    priceItem1Id, '普通挂号', '挂号', 20.00, '普通门诊挂号费'
  );
  db.prepare('INSERT INTO price_items (id, name, category, price, description) VALUES (?, ?, ?, ?, ?)').run(
    priceItem2Id, '专家挂号', '挂号', 50.00, '专家门诊挂号费'
  );
  db.prepare('INSERT INTO price_items (id, name, category, price, description) VALUES (?, ?, ?, ?, ?)').run(
    priceItem3Id, '血常规检查', '检查', 80.00, '血液常规检测'
  );
  db.prepare('INSERT INTO price_items (id, name, category, price, description) VALUES (?, ?, ?, ?, ?)').run(
    priceItem4Id, 'B超检查', '检查', 150.00, '腹部B超检查'
  );
  db.prepare('INSERT INTO price_items (id, name, category, price, description) VALUES (?, ?, ?, ?, ?)').run(
    priceItem5Id, '狂犬疫苗', '疫苗', 60.00, '狂犬疫苗接种'
  );

  const today = nowDate();
  const tomorrow = addDays(today, 1);

  function createScheduleAndSlots(doctorId, date, startTime, endTime, capacity) {
    const scheduleId = uuidv4();
    db.prepare('INSERT INTO schedules (id, doctor_id, date, start_time, end_time, capacity, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
      scheduleId, doctorId, date, startTime, endTime, capacity, now()
    );

    const [startH, startM] = startTime.split(':').map(Number);
    const [endH, endM] = endTime.split(':').map(Number);
    const startMinutes = startH * 60 + startM;
    const endMinutes = endH * 60 + endM;
    const slotDuration = 30;
    const slotCount = Math.floor((endMinutes - startMinutes) / slotDuration);
    const perSlot = Math.ceil(capacity / slotCount);

    for (let i = 0; i < slotCount; i++) {
      const slotStart = startMinutes + i * slotDuration;
      const slotEnd = slotStart + slotDuration;
      const sH = Math.floor(slotStart / 60);
      const sM = slotStart % 60;
      const eH = Math.floor(slotEnd / 60);
      const eM = slotEnd % 60;
      const slotStartTime = `${String(sH).padStart(2, '0')}:${String(sM).padStart(2, '0')}`;
      const slotEndTime = `${String(eH).padStart(2, '0')}:${String(eM).padStart(2, '0')}`;
      const slotId = uuidv4();
      db.prepare('INSERT INTO slots (id, schedule_id, start_time, end_time, total, remaining, status, version, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)').run(
        slotId, scheduleId, slotStartTime, slotEndTime, perSlot, perSlot, 'available', now()
      );
    }
  }

  createScheduleAndSlots(doc1Id, today, '09:00', '12:00', 12);
  createScheduleAndSlots(doc1Id, tomorrow, '09:00', '12:00', 12);
  createScheduleAndSlots(doc2Id, today, '14:00', '17:00', 10);
  createScheduleAndSlots(doc2Id, tomorrow, '14:00', '17:00', 10);
  createScheduleAndSlots(doc3Id, today, '09:00', '12:00', 8);
  createScheduleAndSlots(doc3Id, tomorrow, '09:00', '12:00', 8);
  createScheduleAndSlots(doc4Id, today, '14:00', '17:00', 8);
  createScheduleAndSlots(doc4Id, tomorrow, '14:00', '17:00', 8);

  console.log('数据库初始化完成！');
  console.log(`创建了 2 个科室, 4 个医生, 2 个主人, 3 个宠物, 5 个价目项, 8 个排班及对应号源`);
}

init().catch(err => {
  console.error('数据库初始化失败:', err);
  process.exit(1);
});
