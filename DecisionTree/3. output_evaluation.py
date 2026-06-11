import copy
import itertools
import json
import random
from collections import defaultdict, Counter
import time

import numpy as np
import pandas as pd
from matplotlib import pyplot as plt
from numpy.ma.core import argmax
# from torch.utils.tensorboard.summary import histogram

import metrics_utils
import utils

class MyJSONEncoder(json.JSONEncoder):
    def default(self, obj):
        if isinstance(obj, np.integer):
            return int(obj)
        if isinstance(obj, np.floating):
            return float(obj)
        if isinstance(obj, np.ndarray):
            return obj.tolist()
        return super(MyJSONEncoder, self).default(obj)

def count_leaves(node):
    if node is None:
        return 0  # 如果当前节点是空，返回 0
    left = node.get('left', None)
    right = node.get('right', None)
    if left is None and right is None:  # 判断是否为叶子节点
        return 1
    # 否则，递归计算左子树和右子树的叶子节点数量
    return count_leaves(left) + count_leaves(right)


def calculate_leaf_avg_FoBA(node):
    algorithm_counter = []
    def dfs(node):
        if node is None:
            return (0, 0)  # (属性值的总和, 叶子节点数量)
        left = node.get('left', None)
        right = node.get('right', None)
        if left is None and right is None:  # 判断是否为叶子节点
            algorithm_counter.append(node['best_algorithm'][argmax(node['FoBA_list'])])
            return (max(node['FoBA'])/node['num'] if type(node['FoBA']) == list else node['FoBA'], 1)
        # 递归计算左子树和右子树的总和与叶子节点数量
        left_sum, left_count = dfs(left)
        right_sum, right_count = dfs(right)
        return (left_sum + right_sum, left_count + right_count)
    total_sum, total_count = dfs(node)
    print(Counter(algorithm_counter))
    return total_sum / total_count if total_count > 0 else 0  # 防止除以 0


def get_avg_dp_output(data, metric, metric_type, algorithm, epsilon, time):
    func = getattr(utils, 'run' + algorithm)
    metric_func = getattr(metrics_utils, metric)
    error = 0
    data = np.array(data)
    data = data.astype(int)
    for i in range(time):

        noise_data = func(data, epsilon)
        if metric_type == 'T':
            error += metric_func(data, noise_data, 0.5) / time
        else:
            error += metric_func(data, noise_data) / time
        # error += metric_func(data, noise_data)/time
    return error

def get_best_algorithm_v2(version, data_features, sub_dt, metric):
    cur_metrics = metric.split('-')
    # algorithm_list = []
    # percent_list = []
    # for metric in cur_metrics:
    #     algorithm, percent = get_best_algorithm(version, data_features, sub_dt, metric)
    #     algorithm_list.append(algorithm)
    #     percent_list.append(percent)

    algorithm_map = {}
    for metric in cur_metrics:
        algorithm, nums = get_best_algorithm(version, data_features, sub_dt, metric)
        if sum(nums) != 0:
            # percents = [num / sum(nums) for num in nums]
            new_map = dict(zip(algorithm, nums))
            for key in new_map.keys():
                algorithm_map[key] = algorithm_map.get(key, 0) + new_map[key]
            return random.choices(list(algorithm_map.keys()), weights=list(algorithm_map.values()), k=1)
        else:
            return 'Laplace'

def get_best_algorithm(version, data_features, sub_dt, metric, epsilon):
    with open(f'output/{version}_decision_tree_{metric}_{sub_dt}_{epsilon}.json', 'r') as f:
        tree = json.load(f)

        while tree is not None:
            if 'feature' not in tree:
                return tree['best_algorithm'][argmax(tree['FoBA_list'])], tree['FoBA']
                # return tree['best_algorithm'][tree['FoBA'].index(max(tree['FoBA']))], max(tree['FoBA'])
                # return random.choices(tree['best_algorithm'], weights=tree['FoBA'], k=1)[0]
                # return {'algorithm': tree['best_algorithm'], 'FoBA': tree['FoBA']} # 返回叶子节点的最佳算法及其
            featureValue = data_features[tree['feature']]
            if featureValue <= tree['split']:
                if tree['left'] is None:
                    return tree['best_algorithm'], tree['FoBA']
                tree = tree['left']
            else:
                if tree['right'] is None:
                    return tree['best_algorithm'], tree['FoBA']
                tree = tree['right']
    return 'Unknown Algorithm', 0 # , 'FoBA': 0} # 如果无法决策

def get_keys_with_min_value(d):
    # 找到字典中的最小值
    min_value = min(d.values())

    # 找到所有值等于最小值的键
    keys_with_min_value = [key for key, value in d.items() if value <= min_value*1.1]

    return keys_with_min_value


algorithm_list = ['DAWA', 'Privelet', 'MWEM', 'HB', 'DPcube', 'Laplace', 'AHP', 'PHP', 'EFPA']
sub_dt_algorithm = [
    'BAC',
    # 'GRC',
    #                 'MARC',
    # 'RVC'
]

sub_dt_algorithm_map = defaultdict(int)

def output_evaluation(version, metrics, metrics_type_map, epsilon):
    # 决策树评估
    print('决策树评估: ')
    run_epsilon = round(epsilon - epsilon*0.1, 2)
    for metric in metrics:
        for dt_algorithm in sub_dt_algorithm:
            with open(f'output/{version}_decision_tree_{metric}_{dt_algorithm}_{run_epsilon}.json', 'r') as f:
                data = json.load(f)
                leaves_num = count_leaves(data)
                avg_FoBA = calculate_leaf_avg_FoBA(data)
            print(metric, dt_algorithm, leaves_num, round(avg_FoBA, 2))

    # 用 验证集 进行验证
    print('用 验证集 进行验证')
    # test_index = [249,281,287,309,332,340,353,358,371,406,427,443,491,492,571,593,607,612,735,742,743,773]
    num = 100
    off = 0
    histogram_feature_map = {}
    noisy_histogram_feature_map = {}
    histograms_data_map = {}
    for metric in metrics:
        noisy_histogram_feature = pd.read_csv(f"raw_data/test/{version}_{metric}_{'noisy'}_generated_lists_features.csv").to_dict(orient='records')
        histogram_feature = pd.read_csv(
            f"raw_data/test/{version}_{metric}_{'nnoisy'}_generated_lists_features.csv").to_dict(orient='records')
        # histogram_feature = [histogram_feature[idx] for idx in test_index]
        histogram_feature_map[metric] = histogram_feature # [histogram_feature[i] for i in indices]
        noisy_histogram_feature_map[metric] = noisy_histogram_feature
        # 获取直方图数据
        with open(f'raw_data/test/{version}_{metric}_generated_lists.json') as f:
            histograms_data = json.load(f)
            histograms_data = np.array(histograms_data, dtype=object)
            # histograms_data = [histograms_data[idx] for idx in test_index]
            histograms_data_map[metric] = histograms_data #[histograms_data[i] for i in indices]
    Acc = {}
    Loss = {}
    nAcc = {}
    nLoss = {}
    LapLoss = {}
    randomLoss = {}
    newLapLoss = {}
    newLapAcc = {}
    LapAcc = {}
    avg_ret_map = {}
    # with open(f'DELPHI_data/{version}_{metrics[0]}_DELPHI_data.json', 'r') as f:
    #     error_data = json.load(f)


    # epsilon1_list = [0.1, 0.3, 0.5, 0.7, 0.9]
    # epsilon2_list = [0.09, 0.27, 0.45, 0.63, 0.81]
    epsilon1_list = [epsilon]
    epsilon2_list = [round(epsilon - epsilon*0.1, 2)]

    # 单指标测试

    for metric in metrics:
        # 先计算所有指标下，所有算法的推荐结果
        metric_type = metrics_type_map[metric]
        start = time.time()
        for data_idx, data in enumerate(histograms_data_map[metric]):
            avg_ret_map[data_idx] = {}
            # for metric in metrics:
            avg_ret_map[data_idx][metric] = {}
            t = 200
            # circle = True
            # while circle:
            for epsilon in epsilon1_list:
                avg_ret_map[data_idx][metric][epsilon] = {}
                avg_ret_map[data_idx][metric][round(epsilon-epsilon*0.1 , 2)] = {}
                for algorithm in algorithm_list:
                    avg_ret_map[data_idx][metric][epsilon][algorithm] = get_avg_dp_output(data, metric, metric_type,
                                                                                              algorithm, epsilon, t)
                    avg_ret_map[data_idx][metric][round(epsilon-epsilon*0.1 , 2)][algorithm] = get_avg_dp_output(data, metric, metric_type, algorithm, round(epsilon-epsilon*0.1 , 2), t)
                # circle = False
                # if t != 100 and 0 in avg_ret_map[data_idx][metric].values():
                #     circle = True
                #     t += 20
        end = time.time()
        print('计算的运算时间：', end - start)


        Acc[metric] = {}
        Loss[metric] = {}
        nAcc[metric] = {}
        nLoss[metric] = {}
        LapLoss[metric] = {}
        newLapLoss[metric] = {}
        randomLoss[metric] = {}
        LapAcc[metric] = {}
        newLapAcc[metric] = {}
        Loss_list = []


        for epsilon in epsilon1_list:
            total_num = 0
            lap_wrong_num = 0
            for sub_dt in sub_dt_algorithm:
                Acc[metric][sub_dt] = 0
                Loss[metric][sub_dt] = 0

                nAcc[metric][sub_dt] = 0
                nLoss[metric][sub_dt] = 0

                LapAcc[metric][sub_dt] = {}
                LapLoss[metric][sub_dt] = {}

                newLapAcc[metric][sub_dt] = 0
                newLapLoss[metric][sub_dt] = 0
                randomLoss[metric][sub_dt] = 0


                for data_idx, data in enumerate(histograms_data_map[metric]):
                    data_features = histogram_feature_map[metric][data_idx]
                    noisy_data_features = noisy_histogram_feature_map[metric][data_idx]
                    data_features['epsilon'] = round(epsilon-epsilon*0.1 , 2)
                    noisy_data_features['epsilon'] = round(epsilon - epsilon * 0.1, 2)
                    # if metric == 'Max_element_C':
                    #     print('xxx')
                    best_algorithm, _ = get_best_algorithm(version, data_features, sub_dt, metric, round(epsilon-epsilon*0.1 , 2))
                    noisy_best_algorithm, _ = get_best_algorithm(version, noisy_data_features, sub_dt, metric, round(epsilon-epsilon*0.1 , 2))

                    if best_algorithm == 'Unknown Algorithm':
                        break
                    acc_best_algorithm_list = get_keys_with_min_value(avg_ret_map[data_idx][metric][round(epsilon-epsilon*0.1 , 2)])
                    # print([avg_ret_map[data_idx][metric][epsilon][algorithm] for algorithm in acc_best_algorithm_list])
                    # print('----------------------------------------------------------------')
                    acc_best_algorithm = acc_best_algorithm_list[0]
                    # if best_algorithm not in acc_best_algorithm_list and compare_algorithm in acc_best_algorithm_list:
                    #     lap_wrong_num += 1
                    total_num += 1
                    temp = {}
                    epsilon_str = f'{epsilon:.2f}'
                    # for algorithm in algorithm_list:
                    #     temp[algorithm] = error_data[epsilon_str][algorithm][data_idx]
                    # other_acc_best_algorithm_list = get_keys_with_min_value(temp)
                    # if temp[best_algorithm] > temp[other_acc_best_algorithm_list[0]]:
                    #     print('fuckkkkk')
                    #     print(data_idx)
                    #     print(best_algorithm, other_acc_best_algorithm_list[0])
                    #     print(temp[best_algorithm], temp[other_acc_best_algorithm_list[0]])
                    # if best_algorithm not in other_acc_best_algorithm_list:
                    #     print('fuckkkkk')
                    #     print(best_algorithm, other_acc_best_algorithm_list)
                    #     print(temp[best_algorithm], temp[other_acc_best_algorithm_list[0]])
                    #     print(avg_ret_map[data_idx][metric][epsilon][best_algorithm], avg_ret_map[data_idx][metric][epsilon][other_acc_best_algorithm_list[0]])
                    newEpsilon = round(epsilon-epsilon*0.1 , 2)
                    # if best_algorithm not in acc_best_algorithm_list:
                    #     if avg_ret_map[data_idx][metric][newEpsilon][best_algorithm] / avg_ret_map[data_idx][metric][newEpsilon][acc_best_algorithm] > 1.5:
                    #         print(histograms_data_map[metric][data_idx])
                    #         print(best_algorithm, acc_best_algorithm_list, avg_ret_map[data_idx][metric][newEpsilon][best_algorithm], avg_ret_map[data_idx][metric][newEpsilon][acc_best_algorithm], avg_ret_map[data_idx][metric][newEpsilon][compare_algorithm], avg_ret_map[data_idx][metric][epsilon][compare_algorithm])
                        # best_algorithm = acc_best_algorithm_list[0]
                    # else:
                        # print(best_algorithm)
                        # print(best_algorithm, acc_best_algorithm_list)
                        # print(avg_ret_map[data_idx][metric][epsilon][best_algorithm] / (0.001 if avg_ret_map[data_idx][metric][epsilon][acc_best_algorithm] == 0 else avg_ret_map[data_idx][metric][epsilon][acc_best_algorithm]), avg_ret_map[data_idx][metric][epsilon][compare_algorithm] / (0.001 if avg_ret_map[data_idx][metric][epsilon][acc_best_algorithm] == 0 else avg_ret_map[data_idx][metric][epsilon][acc_best_algorithm]))
                    # if avg_ret_map[data_idx][metric][compare_algorithm] != min(avg_ret_map[data_idx][metric].values()):
                    #     print('xxx')
                    # if acc_best_algorithm != best_algorithm:
                    #     print('xxx')
                    # if avg_ret_map[data_idx][metric][best_algorithm] > avg_ret_map[data_idx][metric][compare_algorithm]:
                    #     print(f'{data_idx} laplace is better')
                    # if avg_ret_map[data_idx][metric][best_algorithm] == avg_ret_map[data_idx][metric][compare_algorithm] and compare_algorithm not in acc_best_algorithm_list:
                    #     print(f'{data_idx} laplace is same as {best_algorithm} but not in the {acc_best_algorithm_list}')
                    # compare_algorithm = compare_algorithm

                    # best_effect = min(0.001 if avg_ret_map[data_idx][metric][newEpsilon][acc_best_algorithm] == 0 else avg_ret_map[data_idx][metric][newEpsilon][acc_best_algorithm], avg_ret_map[data_idx][metric][epsilon][compare_algorithm])
                    best_effect = 0.001 if avg_ret_map[data_idx][metric][newEpsilon][acc_best_algorithm] == 0 else avg_ret_map[data_idx][metric][newEpsilon][acc_best_algorithm]

                    Acc[metric][sub_dt] += 1 if best_algorithm in acc_best_algorithm_list else 0
                    Loss[metric][sub_dt] += avg_ret_map[data_idx][metric][newEpsilon][best_algorithm] / best_effect
                    Loss_list.append({key: avg_ret_map[data_idx][metric][newEpsilon][key] for key in algorithm_list})

                    nAcc[metric][sub_dt] += 1 if noisy_best_algorithm in acc_best_algorithm_list else 0
                    nLoss[metric][sub_dt] += avg_ret_map[data_idx][metric][newEpsilon][noisy_best_algorithm] / best_effect
                    for compare_algorithm in algorithm_list:
                        LapAcc[metric][sub_dt][compare_algorithm] = LapAcc[metric][sub_dt].get(compare_algorithm, 0)
                        LapAcc[metric][sub_dt][compare_algorithm] += 1 if compare_algorithm in acc_best_algorithm_list else 0
                        LapLoss[metric][sub_dt][compare_algorithm] = LapLoss[metric][sub_dt].get(compare_algorithm, 0)
                        LapLoss[metric][sub_dt][compare_algorithm] += avg_ret_map[data_idx][metric][newEpsilon][compare_algorithm] / best_effect

                    # newLapAcc[metric][sub_dt] += 1 if compare_algorithm in acc_best_algorithm_list else 0
                    # newLapLoss[metric][sub_dt] += avg_ret_map[data_idx][metric][epsilon][compare_algorithm] / best_effect

                    randomLoss[metric][sub_dt] += avg_ret_map[data_idx][metric][newEpsilon][random.choice(algorithm_list)] / (0.001 if avg_ret_map[data_idx][metric][newEpsilon][acc_best_algorithm] == 0 else avg_ret_map[data_idx][metric][newEpsilon][acc_best_algorithm])
                Acc[metric][sub_dt] /= len(histograms_data_map[metric])
                Loss[metric][sub_dt] /= len(histograms_data_map[metric])

                nAcc[metric][sub_dt] /= len(histograms_data_map[metric])
                nLoss[metric][sub_dt] /= len(histograms_data_map[metric])

                for compare_algorithm in algorithm_list:
                    LapAcc[metric][sub_dt][compare_algorithm] /= len(histograms_data_map[metric])
                    LapLoss[metric][sub_dt][compare_algorithm] /= len(histograms_data_map[metric])

                newLapLoss[metric][sub_dt] /= len(histograms_data_map[metric])
                randomLoss[metric][sub_dt] /= len(histograms_data_map[metric])
                AccMap = {}
                AccMap['recommend'] = Acc[metric][sub_dt]
                AccMap['noisy_recommend'] = nAcc[metric][sub_dt]
                for algorithm in algorithm_list:
                    AccMap[algorithm] = LapAcc[metric][sub_dt][algorithm]

                LossMap = {}
                LossMap['recommend'] = Loss[metric][sub_dt]
                LossMap['noisy_recommend'] = nLoss[metric][sub_dt]
                for algorithm in algorithm_list:
                    LossMap[algorithm] = LapLoss[metric][sub_dt][algorithm]

                # 将字典保存为 JSON 文件
                with open(f'AnalysisData&graph/{metric}_{epsilon_str}_AccMap.json', 'w') as f:
                    json.dump(AccMap, f)

                with open(f'AnalysisData&graph/{metric}_{epsilon_str}_LossMap.json', 'w') as f:
                    json.dump(LossMap, f)

                with open(f'AnalysisData&graph/{metric}_{epsilon_str}_LossList.json', 'w') as f:
                    json.dump(Loss_list, f)

                # 绘制柱状图
                def plot_bar(data, title, filename):
                    keys = list(data.keys())
                    values = list(data.values())

                    plt.figure()
                    plt.bar(keys, values)
                    plt.title(title)
                    plt.xlabel('Key')
                    plt.ylabel('Value')
                    plt.savefig(filename, format='svg')
                    plt.close()

                # 绘制 AccMap 的柱状图
                plot_bar(AccMap, 'Accuracy Map', f'AnalysisData&graph/{metric}_{epsilon_str}_AccMap.svg')

                # 绘制 LossMap 的柱状图
                plot_bar(LossMap, 'Loss Map', f'AnalysisData&graph/{metric}_{epsilon_str}_LossMap.svg')

                # print(f'最优算法的准确率: {Acc}')
        # print(f'推荐算法的损失: {Loss}')
        # print(LapLoss)
        # print(randomLoss)
        #         print(f'---------<{sub_dt}-{epsilon}>------------')
        #         print(lap_wrong_num, total_num)
        #         print(Acc[metric][sub_dt])
        #         print(LapAcc[metric][sub_dt])
        #         print(f'{metric}---{Loss[metric][sub_dt]}---{LapLoss[metric][sub_dt]}---{newLapLoss[metric][sub_dt]}')
            # print(f'{"better than Lap" if Loss[metric][sub_dt] < LapLoss[metric][sub_dt] else "Less than Lap"}')




    # 双指标测试
    # two_metrics = ['{}-{}'.format(i, j) for i, j in itertools.combinations(metrics, 2)]
    # for metric in two_metrics:
    #     cur_metrics = metric.split('-')
    #     Acc[metric] = {}
    #     Loss[metric] = {}
    #     LapLoss[metric] = {}
    #     randomLoss[metric] = {}
    #
    #     for sub_dt in sub_dt_algorithm:
    #         Acc[metric][sub_dt] = 0
    #         Loss[metric][sub_dt] = 0
    #         LapLoss[metric][sub_dt] = 0
    #         randomLoss[metric][sub_dt] = 0
    #         for data_idx, data in enumerate(histograms_data_map[metric]):
    #             data_features = histogram_feature_map[metric][data_idx]
    #             data_features['epsilon'] = 1.0
    #             best_algorithm = get_best_algorithm_v2(version, data_features, sub_dt, metric)
    #             if best_algorithm == 'Unknown Algorithm':
    #                 print(f'{metric}-{sub_dt} 发生错误')
    #                 break
    #             acc_best_algorithm = min(avg_ret_map[data_idx][cur_metrics[0]]+avg_ret_map[data_idx][cur_metrics[1]], key=avg_ret_map[data_idx][cur_metrics[0]].get)
    #             Acc[metric][sub_dt] += 1 if best_algorithm == acc_best_algorithm else 0
    #             Loss[metric][sub_dt] += avg_ret_map[data_idx][metric][best_algorithm] / (0.001 if avg_ret_map[data_idx][metric][acc_best_algorithm] == 0 else avg_ret_map[data_idx][metric][acc_best_algorithm])
    #             LapLoss[metric][sub_dt] += avg_ret_map[data_idx][metric][compare_algorithm] / (0.001 if avg_ret_map[data_idx][metric][acc_best_algorithm] == 0 else avg_ret_map[data_idx][metric][acc_best_algorithm])
    #             randomLoss[metric][sub_dt] += avg_ret_map[data_idx][metric][random.choice(algorithm_list)] / (0.001 if avg_ret_map[data_idx][metric][acc_best_algorithm] == 0 else avg_ret_map[data_idx][metric][acc_best_algorithm])
    #         Acc[metric][sub_dt] /= len(histograms_data_map[metric])
    #         Loss[metric][sub_dt] /= len(histograms_data_map[metric])
    #         LapLoss[metric][sub_dt] /= len(histograms_data_map[metric])
    #         randomLoss[metric][sub_dt] /= len(histograms_data_map[metric])
    # print(f'最优算法的准确率: {Acc}')
    # print(f'推荐算法的损失: {Loss}')
    # print(LapLoss)
    # print(randomLoss)


