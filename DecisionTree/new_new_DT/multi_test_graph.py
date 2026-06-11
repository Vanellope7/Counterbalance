from collections import defaultdict

from matplotlib import pyplot as plt
from matplotlib.ticker import PercentFormatter

resultList = [
{'DAWA': 2.069409899720161, 'Privelet': 2.0699898198128603, 'MWEM': 1.730284911397083, 'HB': 2.068699858861898, 'DPcube': 1.7333096382345738, 'Laplace': 2.1345471851083855, 'AHP': 2.1094930058264088, 'PHP': 1.8345419462116832, 'EFPA': 2.0619877183160393, 'recommend': 1.7312451266314108, 'noisy_recommend': 1.733962890875572},
{'DAWA': 0.9272000000000002, 'Privelet': 0.6771750000000005, 'MWEM': 2.1556000000000033, 'HB': 0.7832250000000006, 'DPcube': 1.7464000000000004, 'Laplace': 0.5504000000000002, 'AHP': 0.6653500000000004, 'PHP': 1.6562750000000015, 'EFPA': 0.7095000000000004, 'recommend': 0.6707250000000005, 'noisy_recommend': 0.8061750000000005},
{'DAWA': 2.2829250000000014, 'Privelet': 2.1992000000000003, 'MWEM': 2.3186750000000003, 'HB': 2.284625000000001, 'DPcube': 2.3200000000000003, 'Laplace': 2.204025000000001, 'AHP': 2.2634500000000015, 'PHP': 2.3088, 'EFPA': 2.2501750000000005, 'recommend': 2.2035250000000017, 'noisy_recommend': 2.2479250000000017},
{'DAWA': 1.042175000000001, 'Privelet': 0.944500000000001, 'MWEM': 1.7418500000000012, 'HB': 0.9990500000000013, 'DPcube': 1.9107500000000004, 'Laplace': 0.8814500000000005, 'AHP': 0.7785750000000009, 'PHP': 1.6759500000000016, 'EFPA': 1.000225000000001, 'recommend': 0.8164250000000011, 'noisy_recommend': 0.8788250000000002}
]

curData = {}
colors = ['#46a6df', '#286db6', '#0c903b', '#90c32a', '#fbe313', '#f1b838', '#e15b22', '#c64892', '#5f1b85', '#717070', '#7c5024']
sumResult = defaultdict(int)
for result in resultList:
    for key in result:
        sumResult[key] += result[key]
for key in sumResult:
    sumResult[key] /= len(resultList)

# 提取键和值
categories = ['recommend', 'noisy_recommend', 'DAWA', 'Privelet', 'MWEM', 'HB', 'DPcube', 'Laplace', 'AHP', 'PHP', 'EFPA']
values = [sumResult[key] for key in categories]
fig, ax = plt.subplots(figsize=(8, 6))
# 创建直方图
plt.bar(categories, values, color=colors)

ax.yaxis.set_major_formatter(PercentFormatter(1.0))  # 1.0表示1.0=100%
ax.set_ylim(0, 3)

# 添加标题和标签
plt.title('直方图示例')
plt.xlabel('类别')
plt.ylabel('Loss')
# plt.savefig(f'result/{key}.svg', format='svg', dpi=300)
# 显示图形
plt.show()


