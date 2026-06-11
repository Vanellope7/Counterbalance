a = {
    'a': 1,
    'b': 2,
    'other': 1
}
delete_key_list = []
for key in a:
    if key != 'other':
        if a[key] == a['other']:
            delete_key_list.append(key)
for key in delete_key_list:
    del a[key]
print(a)