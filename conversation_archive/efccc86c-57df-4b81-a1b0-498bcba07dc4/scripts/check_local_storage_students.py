import os
import shutil
import sys
import tempfile

# Set standard output encoding to utf-8
sys.stdout.reconfigure(encoding='utf-8')

chrome_leveldb_dir = r"C:\Users\Jerry\AppData\Local\Google\Chrome\User Data\Default\Local Storage\leveldb"
temp_dir = tempfile.mkdtemp()

print(f"Copying LevelDB from {chrome_leveldb_dir} to {temp_dir}...")
try:
    # Copy all files in the directory
    for item in os.listdir(chrome_leveldb_dir):
        s = os.path.join(chrome_leveldb_dir, item)
        d = os.path.join(temp_dir, item)
        if os.path.isdir(s):
            shutil.copytree(s, d)
        else:
            shutil.copy2(s, d)
    print("LevelDB copied successfully!")
except Exception as e:
    print(f"Error copying LevelDB: {e}")
    sys.exit(1)

# Now, we want to scan the copied LevelDB for 'student_points_db_students'
# LevelDB stores keys and values in .ldb and .log files. Since it's a simple key-value store, 
# and our key 'student_points_db_students' is large, we can search the copied .ldb/.log files directly for the JSON string!
# The JSON string starts with [{"id":" or similar.
print("Scanning copied files for 'student_points_db_students' value...")
found_json = None
for root, dirs, files in os.walk(temp_dir):
    for file in files:
        filepath = os.path.join(root, file)
        try:
            with open(filepath, "rb") as f:
                content = f.read()
                # Search for the key and extract the JSON list that follows
                # The key in Local Storage is often prefixed/encoded e.g. with '_http' or 'student_points_db_students'
                key_bytes = b"student_points_db_students"
                if key_bytes in content:
                    print(f"Found key in file: {file}")
                    # Let's extract the JSON list. It should start with b'[[' or b'[' and end with b']'
                    # Or we can find the start of the JSON array: b'[' followed by b'{"id"'
                    idx = content.find(b'[{"id"')
                    if idx != -1:
                        # Find matching closing bracket
                        # Since it's a student list, let's find the end of the JSON array.
                        # We can just look for the end of the string of the array.
                        end_idx = content.find(b']', idx)
                        # Let's extract and try to decode as UTF-8/UTF-16
                        # Often Chrome Local Storage encodes strings in UTF-16LE or with some null bytes
                        # Let's try to extract from idx to a reasonable length or until it parses as JSON.
                        # Let's extract up to 10MB of data
                        part = content[idx:idx+1024*1024*10]
                        # Clean null bytes if it's UTF-16 or has nulls
                        # If every second byte is null, it's UTF-16LE
                        if b"\x00" in part:
                            # Try decoding as UTF-16LE first
                            try:
                                decoded = part.decode("utf-16le")
                                # find matching bracket in decoded
                                end = decoded.find("]")
                                if end != -1:
                                    found_json = decoded[:end+1]
                                    break
                            except:
                                pass
                            
                            # Otherwise try stripping nulls or normal UTF-8
                            try:
                                cleaned = part.replace(b"\x00", b"").decode("utf-8")
                                end = cleaned.find("]")
                                if end != -1:
                                    found_json = cleaned[:end+1]
                                    break
                            except:
                                pass
                        else:
                            try:
                                decoded = part.decode("utf-8")
                                end = decoded.find("]")
                                if end != -1:
                                    found_json = decoded[:end+1]
                                    break
                            except:
                                pass
        except Exception as e:
            print(f"Error reading file {file}: {e}")

# Clean up temp folder
try:
    shutil.rmtree(temp_dir)
    print("Temp folder cleaned up.")
except Exception as e:
    print(f"Error cleaning up temp folder: {e}")

if found_json:
    print("Successfully extracted student JSON!")
    try:
        import json
        students = json.loads(found_json)
        print(f"Total students parsed from Local Storage: {len(students)}")
        class_counts = {}
        for s in students:
            cls = s.get("class", "Unknown")
            class_counts[cls] = class_counts.get(cls, 0) + 1
        
        print("\nActual Class Counts in Local Storage:")
        for cls in sorted(class_counts.keys()):
            print(f"Class {cls}: {class_counts[cls]} students")
    except Exception as e:
        print(f"Error parsing JSON: {e}")
        # Print a snippet of what we found
        print(found_json[:500])
else:
    print("Could not find student_points_db_students in Local Storage files.")
